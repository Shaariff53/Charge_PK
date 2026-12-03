import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Platform, Pressable, ScrollView, View, type ScrollViewInstance, type ViewInstance } from 'react-native';
import { router, usePreventRemove } from 'expo-router';
import {
  Button,
  Icon,
  Row,
  Screen,
  Skeleton,
  Stack,
  StepIndicator,
  Text,
  TopBar,
  makeStyles,
  useConfirm,
  useReducedMotion,
  useTheme,
  useToast,
} from '@/ui';
import { useTranslation } from '@/locales/i18n';
import type { ChargerListingDraft } from '@/types';
import { DraftService, draftToListing } from '@/services/draftService';
import { chargerRepository } from '@/services';
import { useAppStore } from '@/store/appStore';
import { useQueryClient } from '@tanstack/react-query';
import { Notice, WizardFormContext, type AnchorTarget, type WizardFormValue } from '@/features/host-wizard/form';
import { REVIEW_STEP, STEPS, TOTAL_STEPS } from '@/features/host-wizard/meta';
import { firstErrorField, validateStep, type FieldErrors } from '@/features/host-wizard/validation';
import { BasicsStep } from '@/features/host-wizard/steps/BasicsStep';
import { LocationStep } from '@/features/host-wizard/steps/LocationStep';
import { HardwareStep } from '@/features/host-wizard/steps/HardwareStep';
import { VehiclesStep } from '@/features/host-wizard/steps/VehiclesStep';
import { EnergyStep } from '@/features/host-wizard/steps/EnergyStep';
import { PricingStep } from '@/features/host-wizard/steps/PricingStep';
import { AvailabilityStep } from '@/features/host-wizard/steps/AvailabilityStep';
import { DocumentsStep } from '@/features/host-wizard/steps/DocumentsStep';
import { ReviewStep } from '@/features/host-wizard/steps/ReviewStep';

/** Fields rendered as TextField: these get keyboard focus when they hold the first error. */
const TEXT_FIELDS = new Set(['name', 'description', 'area', 'street', 'houseNo', 'accessInstructions', 'brand', 'model']);

type MeasurableNode = AnchorTarget & {
  measureLayout?: (relativeTo: unknown, onSuccess: (x: number, y: number) => void, onFail?: () => void) => void;
};

/** The shown errors that still apply, with fresh messages. Returns `shown` itself when nothing changed. */
function keepFailing(shown: FieldErrors, step: number, draft: ChargerListingDraft, lang: 'en' | 'ur'): FieldErrors {
  const keys = Object.keys(shown);
  if (!keys.length) return shown;
  const fresh = validateStep(step, draft, lang);
  const next: FieldErrors = {};
  for (const k of keys) if (fresh[k]) next[k] = fresh[k]!;
  return Object.keys(next).length === keys.length && keys.every((k) => next[k] === shown[k]) ? shown : next;
}

/** Host "list your charger" wizard: nine short steps, saved as a draft after every change. */
export default function ChargerListingWizard() {
  const t = useTheme();
  const styles = useStyles();
  const confirm = useConfirm();
  const toast = useToast();
  const reducedMotion = useReducedMotion();
  const { language } = useTranslation();
  const lang: 'en' | 'ur' = language === 'ur' ? 'ur' : 'en';

  const user = useAppStore((s) => s.user);
  const owner = useRef({ id: user?.id, city: user?.city });
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<ChargerListingDraft | null>(null);
  const [step, setStep] = useState(1);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [returnToReview, setReturnToReview] = useState(false);
  const [resumedFrom, setResumedFrom] = useState<number | null>(null);
  const [savedAt, setSavedAt] = useState<Date | null>(null);

  const scrollRef = useRef<ScrollViewInstance>(null);
  const contentRef = useRef<ViewInstance>(null);
  const anchors = useRef<Record<string, MeasurableNode | null>>({});
  const pendingSave = useRef<ChargerListingDraft | null>(null);
  const loaded = useRef(false);

  /* ---------- Load and auto-save the draft ---------- */

  useEffect(() => {
    let alive = true;
    DraftService.loadDraft(owner.current.id, owner.current.city).then((saved) => {
      if (!alive) return;
      const resumeAt = saved.currentStep >= 1 && saved.currentStep <= TOTAL_STEPS ? saved.currentStep : 1;
      setDraft(saved);
      setStep(resumeAt);
      if (resumeAt > 1) setResumedFrom(resumeAt);
      setSavedAt(saved.lastSavedAt ? new Date(saved.lastSavedAt) : null);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!draft) return;
    if (!loaded.current) {
      loaded.current = true;
      return;
    }
    const next = { ...draft, currentStep: step };
    pendingSave.current = next;
    const timer = setTimeout(() => {
      pendingSave.current = null;
      DraftService.saveDraft(next).then(() => setSavedAt(new Date()));
    }, 300);
    return () => clearTimeout(timer);
  }, [draft, step]);

  // Never lose the last few keystrokes when the screen closes.
  useEffect(
    () => () => {
      if (pendingSave.current) DraftService.saveDraft(pendingSave.current);
    },
    []
  );

  const flushSave = useCallback(async () => {
    const pending = pendingSave.current;
    pendingSave.current = null;
    if (pending) await DraftService.saveDraft(pending);
  }, []);

  /* ---------- Errors: shown on Continue, cleared as soon as each field is fixed ---------- */

  // Re-check the shown errors whenever the answers, the step or the language change.
  const [checked, setChecked] = useState({ draft, step, lang });
  if (checked.draft !== draft || checked.step !== step || checked.lang !== lang) {
    setChecked({ draft, step, lang });
    if (draft && step !== REVIEW_STEP) {
      const stillFailing = keepFailing(errors, step, draft, lang);
      if (stillFailing !== errors) setErrors(stillFailing);
    }
  }

  const update = useCallback((patch: Partial<ChargerListingDraft>) => {
    setDraft((prev) => (prev ? { ...prev, ...patch } : prev));
    setDirty(true);
  }, []);

  /* ---------- Scrolling and focus ---------- */

  const anchor = useCallback(
    (name: string) => (node: unknown) => {
      anchors.current[name] = (node as MeasurableNode | null) ?? null;
    },
    []
  );

  const scrollToField = useCallback(
    (name: string) => {
      const node = anchors.current[name];
      const content = contentRef.current;
      if (!node?.measureLayout || !content) return;
      node.measureLayout(
        content,
        (_x, y) => {
          scrollRef.current?.scrollTo({ y: Math.max(0, y - 72), animated: !reducedMotion });
          // Text fields also get focus, so the keyboard is ready to fix the value.
          if (TEXT_FIELDS.has(name)) setTimeout(() => node.focus?.(), reducedMotion ? 0 : 300);
        },
        () => undefined
      );
    },
    [reducedMotion]
  );

  const showErrors = useCallback(
    (forStep: number, errs: FieldErrors) => {
      setErrors(errs);
      const first = firstErrorField(forStep, errs);
      const count = Object.keys(errs).length;
      AccessibilityInfo.announceForAccessibility(
        `${count === 1 ? 'One field needs' : `${count} fields need`} attention. ${first ? errs[first] : ''}`
      );
      // Wait for the error messages to render, then bring the first one into view.
      if (first) setTimeout(() => scrollToField(first), 60);
    },
    [scrollToField]
  );

  /* ---------- Navigation ---------- */

  const goToStep = useCallback(
    (next: number, opts?: { fromReview?: boolean }) => {
      setStep(next);
      setErrors({});
      setResumedFrom(null);
      setReturnToReview(!!opts?.fromReview);
      scrollRef.current?.scrollTo({ y: 0, animated: false });
      AccessibilityInfo.announceForAccessibility(`Step ${next} of ${TOTAL_STEPS}, ${STEPS[next - 1]!.short}`);
    },
    []
  );

  const exitWizard = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/(host)/(tabs)/chargers');
  }, []);

  // Native back gesture or hardware back button: ask first. The draft is kept either way.
  const disablePrevention = usePreventRemove(dirty && Platform.OS !== 'web' && !submitting, ({ repeat }) => {
    confirm({
      title: 'Leave and finish later?',
      message: 'Your draft is saved on this device. You can pick up where you left off.',
      confirmLabel: 'Leave',
      cancelLabel: 'Keep editing',
    }).then(async (ok) => {
      if (!ok) return;
      await flushSave();
      // `repeat` turns the prevention off itself before it retries the navigation.
      repeat();
    });
  });

  const handleExit = async () => {
    if (dirty) {
      const ok = await confirm({
        title: 'Leave and finish later?',
        message: 'Your draft is saved on this device. You can pick up where you left off.',
        confirmLabel: 'Leave',
        cancelLabel: 'Keep editing',
      });
      if (!ok) return;
    }
    await flushSave();
    disablePrevention();
    exitWizard();
  };

  const handleBack = () => {
    if (step > 1) goToStep(step - 1);
  };

  const submit = async () => {
    if (!draft) return;
    for (let s = 1; s < REVIEW_STEP; s += 1) {
      const errs = validateStep(s, draft, lang);
      if (Object.keys(errs).length) {
        goToStep(s, { fromReview: true });
        toast({ message: `${STEPS[s - 1]!.short} needs attention before you submit.`, tone: 'warning' });
        setTimeout(() => showErrors(s, errs), 0);
        return;
      }
    }
    setSubmitting(true);
    pendingSave.current = null;
    try {
      // Send the listing to Charge.pk; closed dates are added once it exists.
      const created = await chargerRepository.createCharger(draftToListing(draft));
      for (const day of draft.blockedDates) {
        await chargerRepository.setDateBlocked(created.id, day, true).catch(() => undefined);
      }
      await DraftService.clearDraft();
      for (const key of ['hostChargers', 'hostCharger', 'notifications']) queryClient.invalidateQueries({ queryKey: [key] });
      setDirty(false);
      disablePrevention();
      toast({ message: 'Listing submitted. Our team reviews it and lets you know by notification.', tone: 'success', duration: 5000 });
      router.replace('/(host)/verification');
    } catch (e) {
      toast({ message: e instanceof Error && e.message ? e.message : 'Could not submit your listing. Please try again.', tone: 'danger' });
      setSubmitting(false);
    }
  };

  const handleContinue = () => {
    if (!draft) return;
    if (step === REVIEW_STEP) {
      submit();
      return;
    }
    const errs = validateStep(step, draft, lang);
    if (Object.keys(errs).length) {
      showErrors(step, errs);
      return;
    }
    goToStep(returnToReview ? REVIEW_STEP : step + 1);
  };

  const formValue = useMemo<WizardFormValue>(
    () => ({ errors, anchor, goToStep: (s: number) => goToStep(s, { fromReview: step === REVIEW_STEP }) }),
    [errors, anchor, goToStep, step]
  );

  /* ---------- Render ---------- */

  const savedLabel = savedAt
    ? `Draft saved ${savedAt.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`
    : 'Your draft saves automatically';
  const errorCount = Object.keys(errors).length;
  const primaryLabel =
    step === REVIEW_STEP ? 'Submit for review' : returnToReview ? 'Save and review' : step === REVIEW_STEP - 1 ? 'Review listing' : 'Continue';

  const header = (
    <View style={styles.headerWrap}>
      <View style={styles.headerColumn}>
        {/* TopBar insets its title 4 more than the page gutter; pull it out so both line up. */}
        <View style={{ marginHorizontal: -t.space.xs }}>
        <TopBar
          title="List your charger"
          subtitle={savedLabel}
          back={false}
          actions={<Button title="Save and exit" variant="ghost" size="sm" onPress={handleExit} accessibilityHint="Your draft is kept" />}
        />
        </View>
        <View style={styles.indicator}>
          <StepIndicator current={step} total={TOTAL_STEPS} title={STEPS[step - 1]!.short} />
        </View>
      </View>
    </View>
  );

  const footer = (
    <View style={styles.footerColumn}>
      {errorCount > 0 ? (
        <Pressable
          onPress={() => {
            const first = firstErrorField(step, errors);
            if (first) scrollToField(first);
          }}
          accessibilityRole="button"
          accessibilityLabel={`${errorCount === 1 ? 'One field needs' : `${errorCount} fields need`} attention. Show the first one.`}
          style={styles.errorBar}
        >
          <Icon name="alert-circle" size="sm" tone="danger" />
          <Text variant="footnote" tone="danger" weight="semibold" style={{ flex: 1 }}>
            {errorCount === 1 ? 'One field needs attention' : `${errorCount} fields need attention`}
          </Text>
          <Text variant="footnote" tone="primary" weight="semibold">
            Show
          </Text>
        </Pressable>
      ) : null}
      <Row gap="md">
        {step > 1 ? <Button title="Back" variant="outline" icon="arrow-back" onPress={handleBack} style={{ flex: 1 }} disabled={submitting} /> : null}
        <Button
          title={primaryLabel}
          iconRight={step === REVIEW_STEP ? 'paper-plane-outline' : 'arrow-forward'}
          onPress={handleContinue}
          loading={submitting}
          style={{ flex: step > 1 ? 2 : 1 }}
          testID="wizard-continue"
        />
      </Row>
    </View>
  );

  if (!draft) {
    return (
      <Screen header={header} scroll={false} padded={false} width="full">
        <View style={[styles.column, { paddingTop: t.space.xl, gap: t.space.lg }]} accessibilityLabel="Loading your draft">
          <Skeleton height={28} width="70%" />
          <Skeleton height={16} />
          <Skeleton height={52} radius={t.radius.md} />
          <Skeleton height={112} radius={t.radius.md} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen header={header} footer={footer} scroll={false} padded={false} width="full">
      <ScrollView ref={scrollRef} style={{ flex: 1 }} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <View ref={contentRef} style={styles.column}>
          <WizardFormContext.Provider value={formValue}>
            <Stack gap="xxl">
              {resumedFrom === step ? (
                <Notice icon="time-outline" tone="primary" title="Welcome back">
                  We saved your progress, so you can carry on from step {step}. Use Back to change earlier answers.
                </Notice>
              ) : null}
              {draft.status !== 'draft' && step === 1 ? (
                <Notice icon="paper-plane-outline" tone="info" title="Already submitted">
                  Changes you make here are saved to your draft. Submit again from the last step to send them for review.
                </Notice>
              ) : null}
              {step === 1 ? <BasicsStep draft={draft} update={update} /> : null}
              {step === 2 ? <LocationStep draft={draft} update={update} /> : null}
              {step === 3 ? <HardwareStep draft={draft} update={update} /> : null}
              {step === 4 ? <VehiclesStep draft={draft} update={update} /> : null}
              {step === 5 ? <EnergyStep draft={draft} update={update} /> : null}
              {step === 6 ? <PricingStep draft={draft} update={update} /> : null}
              {step === 7 ? <AvailabilityStep draft={draft} update={update} /> : null}
              {step === 8 ? <DocumentsStep draft={draft} update={update} /> : null}
              {step === 9 ? <ReviewStep draft={draft} lang={lang} /> : null}
            </Stack>
          </WizardFormContext.Provider>
        </View>
      </ScrollView>
    </Screen>
  );
}

const COLUMN = 560;

const useStyles = makeStyles((t) => ({
  headerWrap: { backgroundColor: t.colors.background, borderBottomWidth: 1, borderBottomColor: t.colors.border },
  headerColumn: { width: '100%', maxWidth: COLUMN + t.layout.screenPadding * 2, alignSelf: 'center' },
  indicator: { paddingHorizontal: t.layout.screenPadding, paddingBottom: t.space.md },
  column: { width: '100%', maxWidth: COLUMN + t.layout.screenPadding * 2, alignSelf: 'center', paddingHorizontal: t.layout.screenPadding },
  scrollContent: { paddingTop: t.space.xxl, paddingBottom: t.space.huge },
  footerColumn: { width: '100%', maxWidth: COLUMN + t.layout.screenPadding * 2, alignSelf: 'center', paddingHorizontal: t.layout.screenPadding, gap: t.space.sm },
  errorBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.sm,
    minHeight: 40,
    paddingHorizontal: t.space.md,
    borderRadius: t.radius.sm,
    backgroundColor: t.colors.dangerSoft,
  },
}));
