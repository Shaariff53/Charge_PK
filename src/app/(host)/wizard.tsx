import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  useWindowDimensions,
  TouchableOpacity,
  Switch,
  Image,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '@/theme';
import { Button, Input, Select, Stepper, Card, Badge } from '@/components/ui';
import { useTranslation } from '@/locales/i18n';
import {
  ChargerListingDraft,
  ChargerConnectorType,
  VerificationDocument,
} from '@/types';
import { DraftService } from '@/services/draftService';
import {
  PAKISTAN_VEHICLE_CATALOG,
  checkVehicleCompatibility,
} from '@/data/vehicleCatalog';
import {
  createStep1Schema,
  createStep2Schema,
  createStep3Schema,
  createStep4Schema,
  createStep5Schema,
  createStep6Schema,
  createStep7Schema,
  createStep8Schema,
} from '@/utils/wizardValidation';
import { ENV } from '@/config/env';

const CITY_OPTIONS = [
  { label: 'Lahore (DHA, Gulberg, Bahria, Model Town)', value: 'Lahore' },
  { label: 'Islamabad (Blue Area, F-6 to F-11, DHA, Bahria)', value: 'Islamabad' },
  { label: 'Rawalpindi (Cantt, Saddar, Chaklala)', value: 'Rawalpindi' },
  { label: 'Karachi (Clifton, DHA, KDA, PECHS)', value: 'Karachi' },
  { label: 'Faisalabad (Canal Road, Madina Town)', value: 'Faisalabad' },
  { label: 'Multan (Cantt, Bosan Road)', value: 'Multan' },
  { label: 'Peshawar (University Town, Hayatabad)', value: 'Peshawar' },
  { label: 'M-2 Motorway Corridors (Bhera / Sukheke Rest Areas)', value: 'M-2 Corridor' },
];

const CONNECTOR_OPTIONS: ChargerConnectorType[] = [
  'Type 2',
  'CCS 2',
  'GB/T',
  '3-Pin UK/PK',
  'CHAdeMO',
];

export default function ChargerListingWizard() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { language } = useTranslation();
  const isTablet = width >= 768;

  const [draft, setDraft] = useState<ChargerListingDraft | null>(null);
  const [currentStep, setCurrentStep] = useState(1);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  // Load draft on mount
  useEffect(() => {
    async function load() {
      const saved = await DraftService.loadDraft();
      setDraft(saved);
      if (saved.currentStep && saved.currentStep >= 1 && saved.currentStep <= 9) {
        setCurrentStep(saved.currentStep);
      }
    }
    load();
  }, []);

  if (!draft) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading draft listing...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Helper to update draft state & auto-save
  const updateDraft = (updates: Partial<ChargerListingDraft>) => {
    const updated = {
      ...draft,
      ...updates,
      currentStep,
      lastSavedAt: new Date().toISOString(),
    };
    setDraft(updated);
    DraftService.saveDraft(updated);
    setErrors({});
  };

  // Step Validation using Zod
  const validateCurrentStep = (): boolean => {
    setErrors({});
    const lang = language === 'ur' ? 'ur' : 'en';

    try {
      if (currentStep === 1) {
        createStep1Schema(lang).parse({
          name: draft.name,
          description: draft.description,
          photos: draft.photos,
        });
      } else if (currentStep === 2) {
        createStep2Schema(lang).parse({
          city: draft.city,
          area: draft.area,
          street: draft.street,
          houseNo: draft.houseNo,
          coordinates: draft.coordinates,
          parkingType: draft.parkingType,
          accessInstructions: draft.accessInstructions,
          accessType: draft.accessType,
          isGatedCommunity: draft.isGatedCommunity,
        });
      } else if (currentStep === 3) {
        createStep3Schema(lang).parse({
          brand: draft.brand,
          model: draft.model,
          hardwareType: draft.hardwareType,
          currentType: draft.currentType,
          connectors: draft.connectors,
          powerKw: draft.powerKw,
          phase: draft.phase,
          cableTethered: draft.cableTethered,
          ocppSmart: draft.ocppSmart,
        });
      } else if (currentStep === 4) {
        createStep4Schema(lang).parse({
          compatibilityMode: draft.compatibilityMode,
          selectedVehicleIds: draft.selectedVehicleIds,
        });
      } else if (currentStep === 5) {
        createStep5Schema(lang).parse({
          isSolar: draft.isSolar,
          solarCapacityKw: draft.solarCapacityKw,
          hasBackupPower: draft.hasBackupPower,
          earthingConfirmed: draft.earthingConfirmed,
          breakerConfirmed: draft.breakerConfirmed,
          electricianInstalled: draft.electricianInstalled,
          safetyAcknowledged: draft.safetyAcknowledged,
        });
      } else if (currentStep === 6) {
        createStep6Schema(lang).parse({
          pricePerHourPkr: draft.pricePerHourPkr,
          pricePerKwhPkr: draft.pricePerKwhPkr,
          idleFeePerHourPkr: draft.idleFeePerHourPkr,
          minBookingHours: draft.minBookingHours,
          commissionRate: draft.commissionRate,
        });
      } else if (currentStep === 7) {
        createStep7Schema().parse({
          schedule: draft.schedule,
          blockedDates: draft.blockedDates,
          bookingMode: draft.bookingMode,
          bufferMinutes: draft.bufferMinutes,
        });
      } else if (currentStep === 8) {
        createStep8Schema(lang).parse({
          cnicFront: draft.cnicFront,
          cnicBack: draft.cnicBack,
          selfie: draft.selfie,
          utilityBill: draft.utilityBill,
          chargerNameplatePhoto: draft.chargerNameplatePhoto,
          breakerPhoto: draft.breakerPhoto,
          isRentedProperty: draft.isRentedProperty,
          landlordNoc: draft.landlordNoc,
        });
      }
      return true;
    } catch (err: any) {
      if (err.errors) {
        const fieldErrors: Record<string, string> = {};
        err.errors.forEach((e: any) => {
          const path = e.path.join('.');
          fieldErrors[path] = e.message;
        });
        setErrors(fieldErrors);
      }
      return false;
    }
  };

  const handleNext = async () => {
    if (!validateCurrentStep()) {
      return;
    }

    if (currentStep < 9) {
      const nextStep = currentStep + 1;
      setCurrentStep(nextStep);
      await DraftService.saveDraft({
        ...draft,
        currentStep: nextStep,
      });
    } else {
      // Step 9: Final Submission
      setSaving(true);
      try {
        await DraftService.submitDraft(draft);
        Alert.alert(
          'Listing Submitted!',
          'Your charger verification request has been received. Our team will review your photos and electrical declaration.',
          [
            {
              text: 'View Status',
              onPress: () => router.replace('/(host)/verification'),
            },
          ]
        );
      } catch (e: any) {
        Alert.alert('Error', e.message || 'Failed to submit listing.');
      } finally {
        setSaving(false);
      }
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      const prevStep = currentStep - 1;
      setCurrentStep(prevStep);
      DraftService.saveDraft({ ...draft, currentStep: prevStep });
    } else {
      router.back();
    }
  };

  // Mock Camera Photo Add for Step 1
  const handleAddPhoto = () => {
    if (draft.photos.length >= 8) {
      Alert.alert('Limit Reached', 'You can upload a maximum of 8 photos.');
      return;
    }
    const samplePhotos = [
      'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?w=600&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1563720223185-11003d516935?w=600&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1617788138017-80ad40651399?w=600&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=600&auto=format&fit=crop',
    ];
    const pickUri = samplePhotos[draft.photos.length % samplePhotos.length];
    const newPhotos = [
      ...draft.photos,
      {
        uri: pickUri,
        gpsStamp: `${draft.coordinates.lat.toFixed(4)}° N, ${draft.coordinates.lng.toFixed(4)}° E (${draft.city})`,
        timestamp: new Date().toISOString(),
      },
    ];
    updateDraft({ photos: newPhotos });
  };

  const handleRemovePhoto = (idx: number) => {
    const updated = draft.photos.filter((_, i) => i !== idx);
    updateDraft({ photos: updated });
  };

  // Mock document capture for Step 8
  const handleCaptureDoc = (docKey: keyof ChargerListingDraft, label: string) => {
    const mockUris: Record<string, string> = {
      cnicFront: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=600&auto=format&fit=crop',
      cnicBack: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=600&auto=format&fit=crop',
      selfie: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=600&auto=format&fit=crop',
      utilityBill: 'https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?w=600&auto=format&fit=crop',
      chargerNameplatePhoto: 'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?w=600&auto=format&fit=crop',
      breakerPhoto: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=600&auto=format&fit=crop',
      landlordNoc: 'https://images.unsplash.com/photo-1450133064473-71024230f91b?w=600&auto=format&fit=crop',
    };

    const doc: VerificationDocument = {
      uri: mockUris[docKey as string] || 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=600&auto=format&fit=crop',
      status: 'pending',
      updatedAt: new Date().toISOString(),
    };

    updateDraft({ [docKey]: doc });
    Alert.alert('In-App Camera Capture', `${label} captured with secure cryptographic timestamp.`);
  };

  // Step Titles
  const STEP_TITLES = [
    'Basics & Photos',
    'Location & Parking Bay',
    'Charger Hardware Specs',
    'Compatible Vehicles',
    'Energy & Electrical Safety',
    'Pricing & Commission',
    'Weekly Availability',
    'Host Verification Docs',
    'Review & Submit',
  ];

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={[styles.container, isTablet && styles.containerTablet]}>
          {/* Header & Step Progress Bar */}
          <View style={styles.topHeader}>
            <View style={styles.topNavRow}>
              <TouchableOpacity
                style={styles.navBtn}
                onPress={handleBack}
                accessibilityLabel="Go back or cancel"
                accessibilityRole="button"
              >
                <Ionicons name="arrow-back" size={24} color={THEME.colors.textPrimary} />
              </TouchableOpacity>
              <View style={styles.headerTitleBox}>
                <Text style={styles.screenHeading}>List Your Charger</Text>
                <Text style={styles.stepCounter}>
                  Step {currentStep} of 9: {STEP_TITLES[currentStep - 1]}
                </Text>
              </View>
              <View style={styles.draftBadge}>
                <Ionicons name="cloud-done" size={14} color={THEME.colors.primary} />
                <Text style={styles.draftBadgeText}>Saved</Text>
              </View>
            </View>

            {/* Progress Bar */}
            <View style={styles.progressBarTrack}>
              <View
                style={[
                  styles.progressBarFill,
                  { width: `${(currentStep / 9) * 100}%` },
                ]}
              />
            </View>
          </View>

          {/* Step Form Body */}
          <ScrollView
            style={styles.scrollBody}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            {/* ---------------- STEP 1: BASICS ---------------- */}
            {currentStep === 1 && (
              <View style={styles.stepSection}>
                <Text style={styles.sectionTitle}>Charger Basics & Photos</Text>
                <Text style={styles.sectionSubtitle}>
                  Name your bay and provide clear photos so drivers can recognize your spot.
                </Text>

                <Input
                  label="CHARGER LISTING NAME"
                  placeholder="e.g. DHA Phase 5 Solar EV Bay"
                  value={draft.name}
                  onChangeText={(name) => updateDraft({ name })}
                  error={errors.name}
                />

                <Input
                  label="PUBLIC DESCRIPTION"
                  placeholder="Describe your charger, parking bay shade, solar generation, and nearby amenities..."
                  value={draft.description}
                  onChangeText={(description) => updateDraft({ description })}
                  error={errors.description}
                  multiline
                  numberOfLines={4}
                />

                {/* Photos List */}
                <View style={styles.photosHeader}>
                  <Text style={styles.inputLabel}>
                    PHOTOS ({draft.photos.length}/8) • 3-8 GPS-STAMPED REQUIRED
                  </Text>
                  <TouchableOpacity
                    style={styles.addPhotoBtn}
                    onPress={handleAddPhoto}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="camera" size={16} color="#ffffff" />
                    <Text style={styles.addPhotoBtnText}>+ In-App Camera</Text>
                  </TouchableOpacity>
                </View>

                {errors.photos && (
                  <Text style={styles.inlineError}>{errors.photos}</Text>
                )}

                <View style={styles.photosGrid}>
                  {draft.photos.map((item, idx) => (
                    <View key={idx} style={styles.photoCard}>
                      <Image source={{ uri: item.uri }} style={styles.photoImg} />
                      {item.gpsStamp && (
                        <View style={styles.gpsStampPill}>
                          <Ionicons name="location" size={10} color="#ffffff" />
                          <Text style={styles.gpsStampText} numberOfLines={1}>
                            {item.gpsStamp}
                          </Text>
                        </View>
                      )}
                      <TouchableOpacity
                        style={styles.removePhotoBtn}
                        onPress={() => handleRemovePhoto(idx)}
                      >
                        <Ionicons name="trash" size={14} color="#ffffff" />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* ---------------- STEP 2: LOCATION ---------------- */}
            {currentStep === 2 && (
              <View style={styles.stepSection}>
                <Text style={styles.sectionTitle}>Location & Parking Bay</Text>
                <Text style={styles.sectionSubtitle}>
                  Pin your exact address and specify how drivers will access your charger.
                </Text>

                <Select
                  label="PRIMARY CITY"
                  options={CITY_OPTIONS}
                  selectedValue={draft.city}
                  onSelect={(city) => updateDraft({ city })}
                />
                {errors.city && <Text style={styles.inlineError}>{errors.city}</Text>}

                <Input
                  label="AREA / SECTOR / PHASE"
                  placeholder="e.g. DHA Phase 5, Sector C"
                  value={draft.area}
                  onChangeText={(area) => updateDraft({ area })}
                  error={errors.area}
                />

                <Input
                  label="STREET / ROAD"
                  placeholder="e.g. Street 14, Main Boulevard"
                  value={draft.street}
                  onChangeText={(street) => updateDraft({ street })}
                  error={errors.street}
                />

                <Input
                  label="HOUSE / BUILDING / PLOT NO."
                  placeholder="e.g. House 24-B"
                  value={draft.houseNo}
                  onChangeText={(houseNo) => updateDraft({ houseNo })}
                  error={errors.houseNo}
                />

                {/* Parking Type Selector */}
                <Text style={styles.inputLabel}>PARKING BAY TYPE</Text>
                <View style={styles.segmentedRow}>
                  {[
                    { id: 'driveway', label: 'Driveway 🚗' },
                    { id: 'garage', label: 'Garage 🏠' },
                    { id: 'street', label: 'Street Bay 🛣️' },
                    { id: 'shared', label: 'Shared Lot 🅿️' },
                  ].map((p) => (
                    <TouchableOpacity
                      key={p.id}
                      style={[
                        styles.segmentBtn,
                        draft.parkingType === p.id && styles.segmentBtnActive,
                      ]}
                      onPress={() => updateDraft({ parkingType: p.id as any })}
                    >
                      <Text
                        style={[
                          styles.segmentText,
                          draft.parkingType === p.id && styles.segmentTextActive,
                        ]}
                      >
                        {p.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {/* Secret Access Instructions */}
                <View style={styles.secretBox}>
                  <View style={styles.secretHeader}>
                    <Ionicons name="lock-closed" size={16} color={THEME.colors.primaryDark} />
                    <Text style={styles.secretTitle}>
                      Access Instructions (Hidden Until Booking Approved)
                    </Text>
                  </View>
                  <Input
                    placeholder="e.g. Gate pass instructions, security code, intercom protocol..."
                    value={draft.accessInstructions}
                    onChangeText={(accessInstructions) =>
                      updateDraft({ accessInstructions })
                    }
                    error={errors.accessInstructions}
                    multiline
                    numberOfLines={3}
                  />
                </View>

                {/* Gated Community & 24/7 Switch */}
                <View style={styles.switchRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.switchLabel}>Gated Community / Security Checkpost</Text>
                    <Text style={styles.switchSub}>Driver must provide vehicle plate at barrier</Text>
                  </View>
                  <Switch
                    value={draft.isGatedCommunity}
                    onValueChange={(isGatedCommunity) =>
                      updateDraft({ isGatedCommunity })
                    }
                    trackColor={{ true: THEME.colors.primary, false: THEME.colors.border }}
                  />
                </View>
              </View>
            )}

            {/* ---------------- STEP 3: HARDWARE ---------------- */}
            {currentStep === 3 && (
              <View style={styles.stepSection}>
                <Text style={styles.sectionTitle}>Charger Hardware Specifications</Text>
                <Text style={styles.sectionSubtitle}>
                  Provide electrical ratings and connectors so only compatible EVs book your bay.
                </Text>

                <Input
                  label="CHARGER BRAND"
                  placeholder="e.g. Wallbox, ABB, Tesla, Autel, Enel X"
                  value={draft.brand}
                  onChangeText={(brand) => updateDraft({ brand })}
                  error={errors.brand}
                />

                <Input
                  label="CHARGER MODEL"
                  placeholder="e.g. Pulsar Plus Type 2 3-Phase"
                  value={draft.model}
                  onChangeText={(model) => updateDraft({ model })}
                  error={errors.model}
                />

                {/* Hardware Type */}
                <Text style={styles.inputLabel}>CHARGER FORM FACTOR</Text>
                <View style={styles.segmentedRow}>
                  {[
                    { id: 'wallbox', label: 'Wallbox ⚡' },
                    { id: 'portable', label: 'Portable Brick 🔌' },
                    { id: 'dc_fast', label: 'DC Fast 🚀' },
                  ].map((h) => (
                    <TouchableOpacity
                      key={h.id}
                      style={[
                        styles.segmentBtn,
                        draft.hardwareType === h.id && styles.segmentBtnActive,
                      ]}
                      onPress={() => updateDraft({ hardwareType: h.id as any })}
                    >
                      <Text
                        style={[
                          styles.segmentText,
                          draft.hardwareType === h.id && styles.segmentTextActive,
                        ]}
                      >
                        {h.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {/* Connector Multi-Select */}
                <Text style={styles.inputLabel}>
                  CONNECTOR TYPES PROVIDED ({draft.connectors.length} SELECTED)
                </Text>
                {errors.connectors && (
                  <Text style={styles.inlineError}>{errors.connectors}</Text>
                )}
                <View style={styles.chipsRow}>
                  {CONNECTOR_OPTIONS.map((c) => {
                    const isSelected = draft.connectors.includes(c);
                    return (
                      <TouchableOpacity
                        key={c}
                        style={[
                          styles.chipItem,
                          isSelected && styles.chipItemActive,
                        ]}
                        onPress={() => {
                          const updated = isSelected
                            ? draft.connectors.filter((item) => item !== c)
                            : [...draft.connectors, c];
                          updateDraft({ connectors: updated });
                        }}
                      >
                        <Ionicons
                          name={isSelected ? 'checkmark-circle' : 'ellipse-outline'}
                          size={16}
                          color={isSelected ? '#ffffff' : THEME.colors.textSecondary}
                        />
                        <Text
                          style={[
                            styles.chipText,
                            isSelected && styles.chipTextActive,
                          ]}
                        >
                          {c}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Max Power Stepper */}
                <View style={styles.stepperSection}>
                  <Text style={styles.inputLabel}>MAX POWER OUTPUT (kW)</Text>
                  <Stepper
                    value={draft.powerKw}
                    min={1}
                    max={120}
                    step={1}
                    unit=" kW"
                    onChange={(powerKw) => updateDraft({ powerKw })}
                  />
                </View>

                {/* Electrical Phase */}
                <Text style={styles.inputLabel}>ELECTRICAL WIRING PHASE</Text>
                <View style={styles.segmentedRow}>
                  {[
                    { id: 'single', label: 'Single Phase (230V - Up to 7.4kW)' },
                    { id: 'three', label: 'Three Phase (400V - 11kW to 22kW+)' },
                  ].map((p) => (
                    <TouchableOpacity
                      key={p.id}
                      style={[
                        styles.segmentBtn,
                        draft.phase === p.id && styles.segmentBtnActive,
                      ]}
                      onPress={() => updateDraft({ phase: p.id as any })}
                    >
                      <Text
                        style={[
                          styles.segmentText,
                          draft.phase === p.id && styles.segmentTextActive,
                        ]}
                      >
                        {p.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {/* Cable Tethered & OCPP Smart Switch */}
                <View style={styles.switchRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.switchLabel}>Tethered Cable Attached</Text>
                    <Text style={styles.switchSub}>Driver does not need to bring their own cable</Text>
                  </View>
                  <Switch
                    value={draft.cableTethered}
                    onValueChange={(cableTethered) => updateDraft({ cableTethered })}
                    trackColor={{ true: THEME.colors.primary, false: THEME.colors.border }}
                  />
                </View>

                <View style={styles.switchRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.switchLabel}>OCPP 1.6 / 2.0 Smart Metering</Text>
                    <Text style={styles.switchSub}>Automated live paisa kWh telemetry logging</Text>
                  </View>
                  <Switch
                    value={draft.ocppSmart}
                    onValueChange={(ocppSmart) => updateDraft({ ocppSmart })}
                    trackColor={{ true: THEME.colors.primary, false: THEME.colors.border }}
                  />
                </View>
              </View>
            )}

            {/* ---------------- STEP 4: COMPATIBLE VEHICLES ---------------- */}
            {currentStep === 4 && (
              <View style={styles.stepSection}>
                <Text style={styles.sectionTitle}>Compatible Vehicles in Pakistan</Text>
                <Text style={styles.sectionSubtitle}>
                  Choose which electric models can charge at your station.
                </Text>

                {/* Mode Selector */}
                <View style={styles.segmentedRow}>
                  <TouchableOpacity
                    style={[
                      styles.segmentBtn,
                      draft.compatibilityMode === 'all_compatible' &&
                        styles.segmentBtnActive,
                    ]}
                    onPress={() => updateDraft({ compatibilityMode: 'all_compatible' })}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        draft.compatibilityMode === 'all_compatible' &&
                          styles.segmentTextActive,
                      ]}
                    >
                      All Vehicles with {draft.connectors.join(' / ')}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.segmentBtn,
                      draft.compatibilityMode === 'custom_selection' &&
                        styles.segmentBtnActive,
                    ]}
                    onPress={() =>
                      updateDraft({ compatibilityMode: 'custom_selection' })
                    }
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        draft.compatibilityMode === 'custom_selection' &&
                          styles.segmentTextActive,
                      ]}
                    >
                      Pick Specific Models
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Vehicle Catalog List */}
                <View style={styles.vehicleList}>
                  {PAKISTAN_VEHICLE_CATALOG.map((v) => {
                    const isSelected =
                      draft.compatibilityMode === 'all_compatible' ||
                      draft.selectedVehicleIds.includes(v.id);
                    const comp = checkVehicleCompatibility(v, draft.connectors);

                    return (
                      <View
                        key={v.id}
                        style={[
                          styles.vehicleCard,
                          isSelected && styles.vehicleCardSelected,
                        ]}
                      >
                        <View style={styles.vehicleHeaderRow}>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.vehicleMake}>{v.make}</Text>
                            <Text style={styles.vehicleModel}>{v.model}</Text>
                            <Text style={styles.vehicleSpecs}>
                              {v.batteryKwh} kWh • Required: {v.connectorType}
                            </Text>
                          </View>

                          {draft.compatibilityMode === 'custom_selection' && (
                            <Switch
                              value={draft.selectedVehicleIds.includes(v.id)}
                              onValueChange={(checked) => {
                                const updated = checked
                                  ? [...draft.selectedVehicleIds, v.id]
                                  : draft.selectedVehicleIds.filter((id) => id !== v.id);
                                updateDraft({ selectedVehicleIds: updated });
                              }}
                              trackColor={{
                                true: THEME.colors.primary,
                                false: THEME.colors.border,
                              }}
                            />
                          )}
                        </View>

                        {/* Mismatch Warning Alert */}
                        {!comp.isCompatible && (
                          <View style={styles.mismatchAlert}>
                            <Ionicons name="warning" size={16} color={THEME.colors.solarAmber} />
                            <Text style={styles.mismatchText}>{comp.warning}</Text>
                          </View>
                        )}
                      </View>
                    );
                  })}
                </View>
              </View>
            )}

            {/* ---------------- STEP 5: ENERGY & SAFETY ---------------- */}
            {currentStep === 5 && (
              <View style={styles.stepSection}>
                <Text style={styles.sectionTitle}>Energy & Electrical Safety</Text>
                <Text style={styles.sectionSubtitle}>
                  Mandatory safety declarations ensure safe charging for hosts and vehicles.
                </Text>

                {/* Solar Array Switch */}
                <View style={styles.switchRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.switchLabel}>Rooftop Solar Array Net-Metered ☀️</Text>
                    <Text style={styles.switchSub}>LESCO / KE / IESCO green energy export</Text>
                  </View>
                  <Switch
                    value={draft.isSolar}
                    onValueChange={(isSolar) => updateDraft({ isSolar })}
                    trackColor={{ true: THEME.colors.solarAmber, false: THEME.colors.border }}
                  />
                </View>

                {draft.isSolar && (
                  <View style={styles.stepperSection}>
                    <Text style={styles.inputLabel}>SOLAR ARRAY CAPACITY (kW)</Text>
                    <Stepper
                      value={draft.solarCapacityKw || 10}
                      min={3}
                      max={50}
                      step={1}
                      unit=" kW"
                      onChange={(solarCapacityKw) => updateDraft({ solarCapacityKw })}
                    />
                  </View>
                )}

                {/* Backup Power Switch */}
                <View style={styles.switchRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.switchLabel}>Load-Shedding Backup / UPS Support 🔋</Text>
                    <Text style={styles.switchSub}>Charger remains active during power cuts</Text>
                  </View>
                  <Switch
                    value={draft.hasBackupPower}
                    onValueChange={(hasBackupPower) => updateDraft({ hasBackupPower })}
                    trackColor={{ true: THEME.colors.primary, false: THEME.colors.border }}
                  />
                </View>

                {/* Mandatory Checkboxes */}
                <Text style={[styles.inputLabel, { marginTop: 16 }]}>
                  MANDATORY ELECTRICAL SAFETY DECLARATIONS
                </Text>

                {[
                  {
                    key: 'earthingConfirmed',
                    label: 'Dedicated Earth Ground Rod (≤ 5 Ohms)',
                    sub: 'Properly grounded to prevent EV chassis electrical leakage.',
                  },
                  {
                    key: 'breakerConfirmed',
                    label: 'Dedicated MCB & 30mA Type A/B RCBO Breaker',
                    sub: 'Separate electrical circuit isolated from household load.',
                  },
                  {
                    key: 'electricianInstalled',
                    label: 'Installed by Certified Electrician',
                    sub: 'Wiring rated for continuous 32A/63A load without overheating.',
                  },
                  {
                    key: 'safetyAcknowledged',
                    label: 'NEPRA Community Charging Safety Protocol',
                    sub: 'Host agrees to inspect cable, socket, and stop charging if overheated.',
                  },
                ].map((item) => {
                  const checked = (draft as any)[item.key];
                  return (
                    <TouchableOpacity
                      key={item.key}
                      style={[
                        styles.checkRow,
                        checked && styles.checkRowActive,
                      ]}
                      onPress={() => updateDraft({ [item.key]: !checked })}
                      activeOpacity={0.8}
                    >
                      <View style={[styles.checkBox, checked && styles.checkBoxActive]}>
                        {checked && <Ionicons name="checkmark" size={16} color="#ffffff" />}
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.checkTitle}>{item.label}</Text>
                        <Text style={styles.checkSub}>{item.sub}</Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}

                {(errors.earthingConfirmed ||
                  errors.breakerConfirmed ||
                  errors.electricianInstalled ||
                  errors.safetyAcknowledged) && (
                  <Text style={styles.inlineError}>
                    All 4 electrical safety declarations are mandatory to publish a charger.
                  </Text>
                )}
              </View>
            )}

            {/* ---------------- STEP 6: PRICING ---------------- */}
            {currentStep === 6 && (
              <View style={styles.stepSection}>
                <Text style={styles.sectionTitle}>Pricing & Commission Preview</Text>
                <Text style={styles.sectionSubtitle}>
                  Set your tariffs. See your net payout after the platform commission.
                </Text>

                <View style={styles.stepperSection}>
                  <Text style={styles.inputLabel}>TARIFF PER kWh (PKR)</Text>
                  <Stepper
                    value={draft.pricePerKwhPkr || 65}
                    min={20}
                    max={250}
                    step={5}
                    prefix="₨ "
                    unit=" / kWh"
                    onChange={(pricePerKwhPkr) => updateDraft({ pricePerKwhPkr })}
                  />
                  <Text style={styles.helperText}>
                    Recommended: ₨ 55 - 75 / kWh to cover solar capital + profit.
                  </Text>
                </View>

                <View style={styles.stepperSection}>
                  <Text style={styles.inputLabel}>HOURLY PARKING / ACCESS FEE (PKR)</Text>
                  <Stepper
                    value={draft.pricePerHourPkr}
                    min={50}
                    max={1000}
                    step={25}
                    prefix="₨ "
                    unit=" / hour"
                    onChange={(pricePerHourPkr) => updateDraft({ pricePerHourPkr })}
                  />
                </View>

                <View style={styles.stepperSection}>
                  <Text style={styles.inputLabel}>OVERSTAY / IDLE PENALTY FEE (PKR / HR)</Text>
                  <Stepper
                    value={draft.idleFeePerHourPkr}
                    min={0}
                    max={500}
                    step={25}
                    prefix="₨ "
                    unit=" / hour"
                    onChange={(idleFeePerHourPkr) => updateDraft({ idleFeePerHourPkr })}
                  />
                  <Text style={styles.helperText}>
                    Applies 15 minutes after vehicle battery reaches 100% SoC.
                  </Text>
                </View>

                {/* Live Commission Card */}
                <View style={styles.commissionCard}>
                  <View style={styles.commissionHeader}>
                    <Ionicons name="calculator" size={20} color={THEME.colors.primaryDark} />
                    <Text style={styles.commissionTitle}>
                      Host Earnings Breakdown ({(draft.commissionRate * 100).toFixed(0)}% Fee)
                    </Text>
                  </View>

                  <View style={styles.commRow}>
                    <Text style={styles.commLabel}>Host Set Rate (per kWh):</Text>
                    <Text style={styles.commVal}>₨ {(draft.pricePerKwhPkr || 65).toFixed(2)}</Text>
                  </View>

                  <View style={styles.commRow}>
                    <Text style={styles.commLabel}>
                      Platform Commission ({draft.commissionRate * 100}%):
                    </Text>
                    <Text style={styles.commFee}>
                      - ₨ {((draft.pricePerKwhPkr || 65) * draft.commissionRate).toFixed(2)}
                    </Text>
                  </View>

                  <View style={styles.commDivider} />

                  <View style={styles.commRow}>
                    <Text style={styles.commNetLabel}>You Receive (Net Payout):</Text>
                    <Text style={styles.commNetVal}>
                      ₨ {((draft.pricePerKwhPkr || 65) * (1 - draft.commissionRate)).toFixed(2)} / kWh
                    </Text>
                  </View>

                  <View style={styles.payoutNotice}>
                    <Ionicons name="flash" size={14} color={THEME.colors.primary} />
                    <Text style={styles.payoutNoticeText}>
                      Instant Raast Payout: Automatically transferred to your Pakistani IBAN within 10
                      minutes of session completion.
                    </Text>
                  </View>
                </View>
              </View>
            )}

            {/* ---------------- STEP 7: AVAILABILITY ---------------- */}
            {currentStep === 7 && (
              <View style={styles.stepSection}>
                <Text style={styles.sectionTitle}>Weekly Availability Schedule</Text>
                <Text style={styles.sectionSubtitle}>
                  Set when your bay is open for reservations and buffer between bookings.
                </Text>

                {/* Booking Mode */}
                <Text style={styles.inputLabel}>BOOKING APPROVAL MODE</Text>
                <View style={styles.segmentedRow}>
                  {[
                    { id: 'instant', label: 'Instant Auto-Book ⚡' },
                    { id: 'manual', label: 'Host Manual Approval 📋' },
                  ].map((b) => (
                    <TouchableOpacity
                      key={b.id}
                      style={[
                        styles.segmentBtn,
                        draft.bookingMode === b.id && styles.segmentBtnActive,
                      ]}
                      onPress={() => updateDraft({ bookingMode: b.id as any })}
                    >
                      <Text
                        style={[
                          styles.segmentText,
                          draft.bookingMode === b.id && styles.segmentTextActive,
                        ]}
                      >
                        {b.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {/* Buffer Minutes */}
                <Text style={styles.inputLabel}>BUFFER TIME BETWEEN BOOKINGS</Text>
                <View style={styles.segmentedRow}>
                  {[15, 30, 45, 60].map((mins) => (
                    <TouchableOpacity
                      key={mins}
                      style={[
                        styles.segmentBtn,
                        draft.bufferMinutes === mins && styles.segmentBtnActive,
                      ]}
                      onPress={() => updateDraft({ bufferMinutes: mins })}
                    >
                      <Text
                        style={[
                          styles.segmentText,
                          draft.bufferMinutes === mins && styles.segmentTextActive,
                        ]}
                      >
                        {mins}m
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {/* Days Schedule */}
                <Text style={[styles.inputLabel, { marginTop: 16 }]}>
                  DAYS OPEN (MON - SUN)
                </Text>
                {Object.keys(draft.schedule).map((dayKey) => {
                  const day = draft.schedule[dayKey];
                  return (
                    <View key={dayKey} style={styles.dayRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.dayName}>
                          {dayKey.charAt(0).toUpperCase() + dayKey.slice(1)}
                        </Text>
                        <Text style={styles.dayHours}>
                          {day.enabled
                            ? `${day.startTime} — ${day.endTime}`
                            : 'Closed / Reserved for Host'}
                        </Text>
                      </View>
                      <Switch
                        value={day.enabled}
                        onValueChange={(val) => {
                          const updated = {
                            ...draft.schedule,
                            [dayKey]: { ...day, enabled: val },
                          };
                          updateDraft({ schedule: updated });
                        }}
                        trackColor={{
                          true: THEME.colors.primary,
                          false: THEME.colors.border,
                        }}
                      />
                    </View>
                  );
                })}
              </View>
            )}

            {/* ---------------- STEP 8: VERIFICATION ---------------- */}
            {currentStep === 8 && (
              <View style={styles.stepSection}>
                <Text style={styles.sectionTitle}>Host Verification Documents</Text>
                <Text style={styles.sectionSubtitle}>
                  Required by NEPRA and State Bank of Pakistan security directives.
                </Text>

                {/* Privacy Badge */}
                <View style={styles.privacyNoticeBox}>
                  <Ionicons name="shield-checkmark" size={20} color={THEME.colors.primaryDark} />
                  <Text style={styles.privacyNoticeText}>
                    Strict Privacy Standard: Identity & utility documents are encrypted with AES-256
                    and exclusively inspected by our Lahore verification audit desk.
                  </Text>
                </View>

                {/* Document Capture List */}
                {[
                  { key: 'cnicFront', title: 'CNIC (Front Photo)', hint: 'Valid Pakistani National ID card' },
                  { key: 'cnicBack', title: 'CNIC (Back Photo)', hint: 'Shows permanent address' },
                  { key: 'selfie', title: 'Live Host Selfie', hint: 'Camera verification of host' },
                  { key: 'utilityBill', title: 'Recent Electricity Bill', hint: 'Shows DISCO reference number (LESCO, KE, IESCO)' },
                  { key: 'chargerNameplatePhoto', title: 'Charger Nameplate Photo', hint: 'Shows brand, model, kW rating & CE mark' },
                  { key: 'breakerPhoto', title: 'Breaker / Sub-Distribution Board', hint: 'Shows dedicated MCB/RCBO breaker' },
                ].map((doc) => {
                  const currentDoc = (draft as any)[doc.key] as VerificationDocument | undefined;
                  const isUploaded = !!currentDoc?.uri;

                  return (
                    <View key={doc.key} style={styles.docCaptureCard}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.docTitle}>{doc.title}</Text>
                        <Text style={styles.docHint}>{doc.hint}</Text>
                        {isUploaded && (
                          <View style={styles.verifiedTag}>
                            <Ionicons name="checkmark-circle" size={14} color={THEME.colors.primary} />
                            <Text style={styles.verifiedTagText}>Captured via Camera</Text>
                          </View>
                        )}
                      </View>

                      <TouchableOpacity
                        style={[
                          styles.cameraBtn,
                          isUploaded && styles.cameraBtnUploaded,
                        ]}
                        onPress={() => handleCaptureDoc(doc.key as any, doc.title)}
                        activeOpacity={0.8}
                      >
                        <Ionicons
                          name={isUploaded ? 'refresh' : 'camera'}
                          size={18}
                          color="#ffffff"
                        />
                        <Text style={styles.cameraBtnText}>
                          {isUploaded ? 'Retake' : 'Capture'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  );
                })}

                {/* Rented Property Landlord NOC */}
                <View style={styles.switchRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.switchLabel}>Rented Property / Tenant</Text>
                    <Text style={styles.switchSub}>
                      Requires Landlord No-Objection Certificate (NOC)
                    </Text>
                  </View>
                  <Switch
                    value={draft.isRentedProperty}
                    onValueChange={(isRentedProperty) => updateDraft({ isRentedProperty })}
                    trackColor={{ true: THEME.colors.primary, false: THEME.colors.border }}
                  />
                </View>

                {draft.isRentedProperty && (
                  <View style={styles.docCaptureCard}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.docTitle}>Landlord NOC Document</Text>
                      <Text style={styles.docHint}>Signed permission allowing domestic EV charger sharing</Text>
                    </View>
                    <TouchableOpacity
                      style={styles.cameraBtn}
                      onPress={() => handleCaptureDoc('landlordNoc', 'Landlord NOC')}
                    >
                      <Ionicons name="camera" size={18} color="#ffffff" />
                      <Text style={styles.cameraBtnText}>Capture</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            )}

            {/* ---------------- STEP 9: REVIEW & SUBMIT ---------------- */}
            {currentStep === 9 && (
              <View style={styles.stepSection}>
                <Text style={styles.sectionTitle}>Review & Submit Listing</Text>
                <Text style={styles.sectionSubtitle}>
                  Check your details. Once submitted, our team will review and approve your charger.
                </Text>

                {/* Summary Cards */}
                <Card variant="elevated" style={styles.reviewCard}>
                  <View style={styles.reviewHeader}>
                    <Text style={styles.reviewSectionTitle}>1. Basics & Photos</Text>
                    <TouchableOpacity onPress={() => setCurrentStep(1)}>
                      <Text style={styles.editLink}>Edit</Text>
                    </TouchableOpacity>
                  </View>
                  <Text style={styles.reviewValBold}>{draft.name}</Text>
                  <Text style={styles.reviewVal}>{draft.description}</Text>
                  <Text style={styles.reviewValMuted}>
                    {draft.photos.length} GPS-stamped photos captured
                  </Text>
                </Card>

                <Card variant="elevated" style={styles.reviewCard}>
                  <View style={styles.reviewHeader}>
                    <Text style={styles.reviewSectionTitle}>2. Location & Bay</Text>
                    <TouchableOpacity onPress={() => setCurrentStep(2)}>
                      <Text style={styles.editLink}>Edit</Text>
                    </TouchableOpacity>
                  </View>
                  <Text style={styles.reviewValBold}>
                    {draft.houseNo}, {draft.street}, {draft.area}, {draft.city}
                  </Text>
                  <Text style={styles.reviewVal}>
                    Parking: {draft.parkingType.toUpperCase()} • Access:{' '}
                    {draft.accessType === '24_7' ? '24/7 Access' : 'Restricted'}
                  </Text>
                </Card>

                <Card variant="elevated" style={styles.reviewCard}>
                  <View style={styles.reviewHeader}>
                    <Text style={styles.reviewSectionTitle}>3. Hardware & Power</Text>
                    <TouchableOpacity onPress={() => setCurrentStep(3)}>
                      <Text style={styles.editLink}>Edit</Text>
                    </TouchableOpacity>
                  </View>
                  <Text style={styles.reviewValBold}>
                    {draft.brand} {draft.model} ({draft.powerKw} kW {draft.phase} phase)
                  </Text>
                  <Text style={styles.reviewVal}>
                    Connectors: {draft.connectors.join(', ')} •{' '}
                    {draft.cableTethered ? 'Tethered Cable' : 'Bring Cable'}
                  </Text>
                </Card>

                <Card variant="elevated" style={styles.reviewCard}>
                  <View style={styles.reviewHeader}>
                    <Text style={styles.reviewSectionTitle}>4. Tariffs & Payout</Text>
                    <TouchableOpacity onPress={() => setCurrentStep(6)}>
                      <Text style={styles.editLink}>Edit</Text>
                    </TouchableOpacity>
                  </View>
                  <Text style={styles.reviewValBold}>
                    ₨ {draft.pricePerKwhPkr}/kWh • ₨ {draft.pricePerHourPkr}/hr
                  </Text>
                  <Text style={styles.reviewVal}>
                    Net Payout to Host: ₨{' '}
                    {((draft.pricePerKwhPkr || 65) * (1 - draft.commissionRate)).toFixed(2)} / kWh
                  </Text>
                </Card>

                <Card variant="elevated" style={styles.reviewCard}>
                  <View style={styles.reviewHeader}>
                    <Text style={styles.reviewSectionTitle}>5. Verification Documents</Text>
                    <TouchableOpacity onPress={() => setCurrentStep(8)}>
                      <Text style={styles.editLink}>Edit</Text>
                    </TouchableOpacity>
                  </View>
                  <Text style={styles.reviewVal}>
                    ✓ CNIC Front & Back • ✓ Host Live Selfie • ✓ Utility Bill • ✓ Breaker Photo
                  </Text>
                </Card>
              </View>
            )}
          </ScrollView>

          {/* Bottom Sticky Action Footer */}
          <View style={styles.stickyFooter}>
            <View style={styles.footerRow}>
              {currentStep > 1 && (
                <View style={{ flex: 1 }}>
                  <Button
                    title="Previous"
                    variant="outline"
                    size="lg"
                    fullWidth
                    onPress={handleBack}
                  />
                </View>
              )}
              <View style={{ flex: 2 }}>
                <Button
                  title={
                    currentStep === 9
                      ? saving
                        ? 'Submitting...'
                        : 'Submit for Verification'
                      : `Continue to Step ${currentStep + 1}`
                  }
                  variant="primary"
                  size="lg"
                  loading={saving}
                  disabled={saving}
                  fullWidth
                  onPress={handleNext}
                />
              </View>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: THEME.colors.background,
  },
  container: {
    flex: 1,
    width: '100%',
    justifyContent: 'space-between',
  },
  containerTablet: {
    maxWidth: 640,
    alignSelf: 'center',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontSize: 14,
    color: THEME.colors.textSecondary,
    fontWeight: '600',
  },
  topHeader: {
    backgroundColor: THEME.colors.surface,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.border,
  },
  topNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 10,
  },
  navBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleBox: {
    flex: 1,
  },
  screenHeading: {
    fontSize: 17,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
  },
  stepCounter: {
    fontSize: 12,
    color: THEME.colors.textSecondary,
    fontWeight: '600',
  },
  draftBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: THEME.colors.primaryMint,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: THEME.radii.full,
  },
  draftBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.colors.primaryDark,
  },
  progressBarTrack: {
    height: 4,
    backgroundColor: THEME.colors.surfaceVariant,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: THEME.colors.primary,
  },
  scrollBody: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  stepSection: {
    gap: 12,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
  },
  sectionSubtitle: {
    fontSize: 13,
    color: THEME.colors.textSecondary,
    lineHeight: 18,
    marginBottom: 8,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 4,
  },
  photosHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  addPhotoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: THEME.colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: THEME.radii.md,
    minHeight: 36,
  },
  addPhotoBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#ffffff',
  },
  photosGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 8,
  },
  photoCard: {
    width: '48%',
    height: 120,
    borderRadius: THEME.radii.md,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: THEME.colors.surfaceVariant,
  },
  photoImg: {
    width: '100%',
    height: '100%',
  },
  gpsStampPill: {
    position: 'absolute',
    bottom: 4,
    left: 4,
    right: 4,
    backgroundColor: 'rgba(0,0,0,0.65)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  gpsStampText: {
    fontSize: 9,
    color: '#ffffff',
    fontWeight: '600',
  },
  removePhotoBtn: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: 'rgba(239, 68, 68, 0.85)',
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inlineError: {
    fontSize: 12,
    color: THEME.colors.error,
    fontWeight: '600',
    marginVertical: 4,
  },
  segmentedRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginVertical: 4,
  },
  segmentBtn: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: THEME.colors.surface,
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: THEME.radii.md,
    borderWidth: 1.5,
    borderColor: THEME.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
  },
  segmentBtnActive: {
    borderColor: THEME.colors.primary,
    backgroundColor: THEME.colors.primaryMint,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '700',
    color: THEME.colors.textSecondary,
    textAlign: 'center',
  },
  segmentTextActive: {
    color: THEME.colors.primaryDark,
  },
  secretBox: {
    backgroundColor: THEME.colors.surface,
    padding: 12,
    borderRadius: THEME.radii.lg,
    borderWidth: 1.5,
    borderColor: THEME.colors.primaryMint,
    marginVertical: 8,
  },
  secretHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  secretTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.colors.primaryDark,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: THEME.colors.surface,
    padding: 14,
    borderRadius: THEME.radii.lg,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    marginVertical: 4,
  },
  switchLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  switchSub: {
    fontSize: 12,
    color: THEME.colors.textSecondary,
    marginTop: 2,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginVertical: 6,
  },
  chipItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: THEME.colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: THEME.radii.full,
    borderWidth: 1.5,
    borderColor: THEME.colors.border,
    minHeight: 40,
  },
  chipItemActive: {
    borderColor: THEME.colors.primary,
    backgroundColor: THEME.colors.primary,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: THEME.colors.textPrimary,
  },
  chipTextActive: {
    color: '#ffffff',
  },
  stepperSection: {
    backgroundColor: THEME.colors.surface,
    padding: 14,
    borderRadius: THEME.radii.lg,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    marginVertical: 4,
  },
  helperText: {
    fontSize: 11,
    color: THEME.colors.textMuted,
    marginTop: 6,
  },
  vehicleList: {
    gap: 10,
    marginTop: 8,
  },
  vehicleCard: {
    backgroundColor: THEME.colors.surface,
    padding: 14,
    borderRadius: THEME.radii.lg,
    borderWidth: 1.5,
    borderColor: THEME.colors.border,
  },
  vehicleCardSelected: {
    borderColor: THEME.colors.primary,
  },
  vehicleHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  vehicleMake: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.colors.textSecondary,
    textTransform: 'uppercase',
  },
  vehicleModel: {
    fontSize: 15,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
  },
  vehicleSpecs: {
    fontSize: 12,
    color: THEME.colors.textSecondary,
    marginTop: 2,
  },
  mismatchAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: THEME.colors.solarAmberBg,
    padding: 8,
    borderRadius: THEME.radii.md,
    marginTop: 8,
    borderWidth: 1,
    borderColor: THEME.colors.solarAmberBorder,
  },
  mismatchText: {
    flex: 1,
    fontSize: 11,
    color: '#78350F',
    fontWeight: '600',
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: THEME.colors.surface,
    padding: 12,
    borderRadius: THEME.radii.lg,
    borderWidth: 1.5,
    borderColor: THEME.colors.border,
    marginVertical: 4,
  },
  checkRowActive: {
    borderColor: THEME.colors.primary,
    backgroundColor: THEME.colors.primaryMint,
  },
  checkBox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: THEME.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
    backgroundColor: THEME.colors.surface,
  },
  checkBoxActive: {
    borderColor: THEME.colors.primary,
    backgroundColor: THEME.colors.primary,
  },
  checkTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  checkSub: {
    fontSize: 11,
    color: THEME.colors.textSecondary,
    marginTop: 2,
    lineHeight: 16,
  },
  commissionCard: {
    backgroundColor: THEME.colors.surface,
    padding: 16,
    borderRadius: THEME.radii.lg,
    borderWidth: 1.5,
    borderColor: THEME.colors.primary,
    marginTop: 12,
  },
  commissionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  commissionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: THEME.colors.primaryDark,
  },
  commRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  commLabel: {
    fontSize: 13,
    color: THEME.colors.textSecondary,
  },
  commVal: {
    fontSize: 13,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  commFee: {
    fontSize: 13,
    fontWeight: '700',
    color: THEME.colors.error,
  },
  commDivider: {
    height: 1,
    backgroundColor: THEME.colors.border,
    marginVertical: 8,
  },
  commNetLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
  },
  commNetVal: {
    fontSize: 16,
    fontWeight: '900',
    color: THEME.colors.primary,
  },
  payoutNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: THEME.colors.primaryMint,
    padding: 10,
    borderRadius: THEME.radii.md,
    marginTop: 12,
  },
  payoutNoticeText: {
    flex: 1,
    fontSize: 11,
    color: THEME.colors.primaryDark,
    lineHeight: 16,
  },
  dayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: THEME.colors.surface,
    padding: 12,
    borderRadius: THEME.radii.md,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    marginVertical: 3,
  },
  dayName: {
    fontSize: 13,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  dayHours: {
    fontSize: 11,
    color: THEME.colors.textSecondary,
    marginTop: 1,
  },
  privacyNoticeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: THEME.colors.primaryMint,
    padding: 12,
    borderRadius: THEME.radii.md,
    marginBottom: 10,
  },
  privacyNoticeText: {
    flex: 1,
    fontSize: 11,
    color: THEME.colors.primaryDark,
    lineHeight: 16,
  },
  docCaptureCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: THEME.colors.surface,
    padding: 14,
    borderRadius: THEME.radii.lg,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    marginVertical: 4,
    gap: 12,
  },
  docTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  docHint: {
    fontSize: 11,
    color: THEME.colors.textSecondary,
    marginTop: 2,
  },
  verifiedTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  verifiedTagText: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.colors.primary,
  },
  cameraBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: THEME.colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: THEME.radii.md,
    minHeight: 40,
  },
  cameraBtnUploaded: {
    backgroundColor: THEME.colors.textSecondary,
  },
  cameraBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#ffffff',
  },
  reviewCard: {
    padding: 14,
    marginBottom: 10,
  },
  reviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  reviewSectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: THEME.colors.primaryDark,
  },
  editLink: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.colors.primary,
  },
  reviewValBold: {
    fontSize: 14,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
    marginBottom: 2,
  },
  reviewVal: {
    fontSize: 12,
    color: THEME.colors.textSecondary,
    lineHeight: 18,
  },
  reviewValMuted: {
    fontSize: 11,
    color: THEME.colors.textMuted,
    marginTop: 4,
  },
  stickyFooter: {
    backgroundColor: THEME.colors.surface,
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: THEME.colors.border,
  },
  footerRow: {
    flexDirection: 'row',
    gap: 12,
  },
});
