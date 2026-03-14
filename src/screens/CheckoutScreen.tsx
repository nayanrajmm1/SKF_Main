import React from 'react';
import {Alert, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, TouchableOpacity, View} from 'react-native';
import {formatPrice} from '../services/productService';
import {styles} from '../styles/appStyles';
import {Coupon, DeliveryQuote, FulfillmentMode, SavedAddressEntry} from '../types/app';

type CheckoutScreenProps = {
  t: Record<string, string>;
  checkoutName: string;
  checkoutPhone: string;
  checkoutAddress: string;
  checkoutScheduleDate: string;
  checkoutScheduleSlot: string;
  scheduleDateOptions: string[];
  scheduleSlotOptions: string[];
  savedAddresses: SavedAddressEntry[];
  fulfillmentMode: FulfillmentMode;
  locationLoading: boolean;
  distanceKm: number | null;
  subtotal: number;
  deliveryQuote: DeliveryQuote | null;
  finalTotal: number;
  maxDeliveryDistanceKm: number;
  isDeliveryOutOfRange: boolean;
  activeCoupons: Coupon[];
  appliedCouponCode: string;
  onChangeName: (value: string) => void;
  onChangePhone: (value: string) => void;
  onChangeAddress: (value: string) => void;
  onChangeScheduleDate: (value: string) => void;
  onChangeScheduleSlot: (value: string) => void;
  onSelectSavedAddress: (value: SavedAddressEntry) => void;
  onDeleteSavedAddress: (value: string) => void;
  onSaveCurrentAddress: () => void;
  onChangeFulfillmentMode: (value: FulfillmentMode) => void;
  onApplyCoupon: (code: string) => void;
  onDetectLocation: () => void;
  onOrderWhatsApp: () => void;
  onPayUpi: () => void;
  onOpenManualUpi: () => void;
};

export function CheckoutScreen({
  t,
  checkoutName,
  checkoutPhone,
  checkoutAddress,
  checkoutScheduleDate,
  checkoutScheduleSlot,
  scheduleDateOptions,
  scheduleSlotOptions,
  savedAddresses,
  fulfillmentMode,
  locationLoading,
  distanceKm,
  subtotal,
  deliveryQuote,
  finalTotal,
  maxDeliveryDistanceKm,
  isDeliveryOutOfRange,
  activeCoupons,
  appliedCouponCode,
  onChangeName,
  onChangePhone,
  onChangeAddress,
  onChangeScheduleDate,
  onChangeScheduleSlot,
  onSelectSavedAddress,
  onDeleteSavedAddress,
  onSaveCurrentAddress,
  onChangeFulfillmentMode,
  onApplyCoupon,
  onDetectLocation,
  onOrderWhatsApp,
  onPayUpi,
  onOpenManualUpi,
}: CheckoutScreenProps) {
  const copyCouponCode = React.useCallback((code: string) => {
    try {
      const clipboardModule = require('@react-native-clipboard/clipboard');
      clipboardModule.default?.setString?.(code);
      Alert.alert(t.coupons, `${code} copied`);
    } catch {
      Alert.alert(t.coupons, code);
    }
  }, [t.coupons]);

  return (
    <KeyboardAvoidingView style={styles.flexOne} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={styles.flexOne}
        contentContainerStyle={[styles.screenContent, styles.checkoutScreenContent]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled">
        <Text style={styles.sectionTitle}>{t.checkout}</Text>

        <View style={styles.formCard}>
          <Text style={styles.inputLabel}>{t.fullName}</Text>
          <TextInput
            value={checkoutName}
            onChangeText={onChangeName}
            placeholder={t.fullName}
            placeholderTextColor="#8D867D"
            style={styles.input}
          />

          <Text style={styles.inputLabel}>{t.phone}</Text>
          <TextInput
            value={checkoutPhone}
            onChangeText={onChangePhone}
            placeholder={t.phone}
            placeholderTextColor="#8D867D"
            keyboardType="phone-pad"
            style={styles.input}
          />

          <Text style={styles.inputLabel}>{t.address}</Text>
          <TextInput
            value={checkoutAddress}
            onChangeText={onChangeAddress}
            placeholder={t.address}
            placeholderTextColor="#8D867D"
            multiline
            style={[styles.input, styles.textArea]}
          />

          <Text style={styles.inputLabel}>{fulfillmentMode === 'delivery' ? t.deliverySlotSelection : t.pickupSchedule}</Text>
          <View style={styles.optionChipRow}>
            {scheduleDateOptions.map(option => (
              <TouchableOpacity
                key={option}
                style={[styles.optionChip, checkoutScheduleDate === option && styles.optionChipActive]}
                onPress={() => onChangeScheduleDate(option)}>
                <Text style={styles.optionChipText}>{option}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.optionChipRow}>
            {scheduleSlotOptions.map(option => (
              <TouchableOpacity
                key={option}
                style={[styles.optionChip, checkoutScheduleSlot === option && styles.optionChipActive]}
                onPress={() => onChangeScheduleSlot(option)}>
                <Text style={styles.optionChipText}>{option}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {checkoutScheduleDate && checkoutScheduleSlot ? (
            <View style={styles.noticeCard}>
              <Text style={styles.noticeText}>{`${t.scheduleFor}: ${checkoutScheduleDate} • ${checkoutScheduleSlot}`}</Text>
            </View>
          ) : null}

          <Text style={styles.inputLabel}>{t.savedAddresses}</Text>
          {savedAddresses.length ? (
            <View style={styles.savedAddressChips}>
              {savedAddresses.map(address => (
                <View key={address.id} style={styles.savedAddressChip}>
                  <TouchableOpacity
                    style={styles.savedAddressSelectArea}
                    activeOpacity={0.85}
                    onPress={() => onSelectSavedAddress(address)}>
                    {address.name ? <Text style={styles.savedAddressChipTitle}>{address.name}</Text> : null}
                    {address.phone ? <Text style={styles.savedAddressChipMeta}>{address.phone}</Text> : null}
                    <Text style={styles.savedAddressChipText}>{address.address}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.savedAddressDeleteButton} onPress={() => onDeleteSavedAddress(address.id)}>
                    <Text style={styles.savedAddressDeleteText}>×</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          ) : (
            <View style={styles.noticeCard}>
              <Text style={styles.noticeText}>{t.noSavedAddresses}</Text>
            </View>
          )}

          <TouchableOpacity style={styles.secondaryActionFull} onPress={onSaveCurrentAddress}>
            <Text style={styles.secondaryActionText}>{t.saveCurrentAddress}</Text>
          </TouchableOpacity>

          <Text style={styles.inputLabel}>Fulfillment</Text>
          <View style={styles.fulfillmentRow}>
            <TouchableOpacity
              style={[styles.fulfillmentButton, fulfillmentMode === 'delivery' && styles.fulfillmentButtonActive]}
              onPress={() => onChangeFulfillmentMode('delivery')}>
              <Text style={styles.fulfillmentButtonText}>{t.delivery}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.fulfillmentButton, fulfillmentMode === 'pickup' && styles.fulfillmentButtonActive]}
              onPress={() => onChangeFulfillmentMode('pickup')}>
              <Text style={styles.fulfillmentButtonText}>{t.pickup}</Text>
            </TouchableOpacity>
          </View>

          {fulfillmentMode === 'delivery' ? (
            <TouchableOpacity style={styles.secondaryActionFull} onPress={onDetectLocation} disabled={locationLoading}>
              <Text style={styles.secondaryActionText}>
                {locationLoading ? t.detectingLocation : t.useCurrentLocation}
              </Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.noticeCard}>
              <Text style={styles.noticeText}>{t.pickupAvailable}</Text>
            </View>
          )}

          {distanceKm !== null && fulfillmentMode === 'delivery' ? (
            <View style={styles.totalCard}>
              <Text style={styles.totalLabel}>{t.distance}</Text>
              <Text style={styles.totalValue}>{distanceKm} km</Text>
            </View>
          ) : null}

          {fulfillmentMode === 'delivery' && isDeliveryOutOfRange ? (
            <View style={styles.noticeCard}>
              <Text style={styles.noticeTitle}>{t.deliveryRadiusExceeded}</Text>
              <Text style={styles.noticeText}>{t.deliveryRadiusExceededHint.replace('30', String(maxDeliveryDistanceKm))}</Text>
            </View>
          ) : null}

          <View style={styles.totalCard}>
            <Text style={styles.totalLabel}>{t.totalValue}</Text>
            <Text style={styles.totalValue}>{formatPrice(subtotal)}</Text>
          </View>

          {fulfillmentMode === 'delivery' && deliveryQuote ? (
            <View style={styles.totalCard}>
              <Text style={styles.totalLabel}>{t.deliveryFee}</Text>
              <Text style={styles.totalValue}>{formatPrice(deliveryQuote.feeValue)}</Text>
            </View>
          ) : null}

          {fulfillmentMode === 'delivery' ? (
            <View style={styles.noticeCard}>
              <Text style={styles.noticeTitle}>{t.deliveryChargesExtraNotice}</Text>
            </View>
          ) : null}

          <View style={styles.totalCard}>
            <Text style={styles.totalLabel}>{t.finalTotal}</Text>
            <Text style={styles.totalValue}>{formatPrice(finalTotal)}</Text>
          </View>

          {activeCoupons.length ? (
            <View style={styles.checkoutCouponWrap}>
              <Text style={styles.inputLabel}>{t.coupons}</Text>
              {activeCoupons.slice(0, 3).map(item => (
                <View key={item.code} style={styles.offerCouponCard}>
                  <View style={styles.flexOne}>
                    <Text style={styles.offerCouponCode}>{item.code}</Text>
                    <Text style={styles.offerCouponText}>{item.description}</Text>
                    <Text style={styles.offerCouponMeta}>
                      {item.type === 'flat' ? `Flat ${item.value} off` : `${item.value}% off`}
                    </Text>
                    <Text style={styles.offerCouponHint}>
                      {subtotal >= item.minOrderValue
                        ? `${t.totalValue}: ${formatPrice(subtotal)}`
                        : `${t.couponMinOrder} (${formatPrice(item.minOrderValue)})`}
                    </Text>
                  </View>
                  <View style={styles.offerCouponActions}>
                    <TouchableOpacity
                      style={[
                        styles.offerApplyButton,
                        appliedCouponCode === item.code && styles.offerApplyButtonApplied,
                        subtotal < item.minOrderValue && styles.offerApplyButtonDisabled,
                      ]}
                      disabled={subtotal < item.minOrderValue}
                      onPress={() => onApplyCoupon(item.code)}>
                      <Text style={styles.offerApplyButtonText}>
                        {appliedCouponCode === item.code
                          ? t.applied
                          : subtotal < item.minOrderValue
                            ? `Min ${formatPrice(item.minOrderValue)}`
                            : t.applyCoupon}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.offerCopyButton} onPress={() => copyCouponCode(item.code)}>
                      <Text style={styles.offerCopyButtonText}>Copy</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
          ) : null}

          <TouchableOpacity style={styles.whatsappAction} onPress={onOrderWhatsApp}>
            <Text style={styles.whatsappActionText}>{isDeliveryOutOfRange ? t.whatsappOrderOnly : t.orderWhatsApp}</Text>
          </TouchableOpacity>

          {!isDeliveryOutOfRange ? (
            <>
              <TouchableOpacity style={styles.primaryAction} onPress={onPayUpi}>
                <Text style={styles.primaryActionText}>{t.payByUpi}</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.secondaryActionFull} onPress={onOpenManualUpi}>
                <Text style={styles.secondaryActionText}>{t.manualUpiPayment}</Text>
              </TouchableOpacity>
            </>
          ) : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
