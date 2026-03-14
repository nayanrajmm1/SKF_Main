import React from 'react';
import {Alert, Modal, ScrollView, Text, TextInput, TouchableOpacity, View} from 'react-native';
import {styles} from '../styles/appStyles';
import {Coupon, CustomerAccount, NotificationRecord} from '../types/app';

type SettingsScreenProps = {
  t: Record<string, string>;
  customer: CustomerAccount;
  language: 'en' | 'hi';
  pushToken?: string;
  pushEnabled?: boolean;
  notifications?: NotificationRecord[];
  latestOrderId?: string | null;
  activeCoupons?: Coupon[];
  onChangeCustomer: (next: CustomerAccount) => void;
  onChangeLanguage: (language: 'en' | 'hi') => void;
  onOpenOrders: () => void;
  onOpenWishlist: () => void;
  onOpenContact: () => void;
  onReorderLatest?: () => void;
  onApplyCoupon?: (code: string) => void;
  onOpenNotification?: (notificationId: string) => void;
};

export function SettingsScreen({
  t,
  customer,
  language,
  pushToken = '',
  pushEnabled = false,
  notifications = [],
  latestOrderId,
  activeCoupons = [],
  onChangeCustomer,
  onChangeLanguage,
  onOpenOrders,
  onOpenWishlist,
  onOpenContact,
  onReorderLatest,
  onApplyCoupon,
  onOpenNotification,
}: SettingsScreenProps) {
  const firstName = customer.name?.trim().split(' ')[0] || t.account;
  const [offersOpen, setOffersOpen] = React.useState(false);

  const copyCouponCode = React.useCallback((code: string) => {
    try {
      const clipboardModule = require('@react-native-clipboard/clipboard');
      clipboardModule.default?.setString?.(code);
      Alert.alert(t.coupons, `${code} copied`);
    } catch {
      Alert.alert(t.coupons, code);
    }
  }, [t.coupons]);

  const copyPushToken = React.useCallback(() => {
    if (!pushToken) {
      Alert.alert(t.notifications, t.unavailable);
      return;
    }
    try {
      const clipboardModule = require('@react-native-clipboard/clipboard');
      clipboardModule.default?.setString?.(pushToken);
      Alert.alert(t.notifications, `${t.pushToken} ${t.copiedLabel}`);
    } catch {
      Alert.alert(t.pushToken, pushToken);
    }
  }, [pushToken, t.copiedLabel, t.notifications, t.pushToken, t.unavailable]);

  return (
    <ScrollView
      style={styles.flexOne}
      contentContainerStyle={styles.screenContent}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled">
      <View style={styles.accountHeroCard}>
        <View>
          <Text style={styles.accountHeroName}>{firstName}</Text>
          <Text style={styles.accountHeroMeta}>{customer.phone || t.phone}</Text>
          <Text style={styles.accountHeroSubtle}>{t.welcomeBack}</Text>
        </View>
        <View style={styles.accountHeroBadge}>
          <Text style={styles.accountHeroBadgeText}>SKF</Text>
        </View>
      </View>

      <View style={styles.accountSectionIntro}>
        <Text style={styles.accountSectionTitle}>{t.accountShortcuts}</Text>
        <Text style={styles.accountSectionMeta}>{t.manageProfile}</Text>
      </View>

      <View style={styles.accountQuickGrid}>
        <TouchableOpacity style={styles.accountQuickCard} onPress={onOpenOrders}>
          <Text style={styles.accountQuickIcon}>▣</Text>
          <Text style={styles.accountQuickLabel}>{t.orders}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.accountQuickCard} onPress={onOpenWishlist}>
          <Text style={styles.accountQuickIcon}>♡</Text>
          <Text style={styles.accountQuickLabel}>{t.wishlist}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.accountQuickCard}
          onPress={() => setOffersOpen(true)}>
          <Text style={styles.accountQuickIcon}>🏷</Text>
          <View style={styles.flexOne}>
            <Text style={styles.accountQuickLabel}>{t.coupons}</Text>
            <Text style={styles.accountQuickMeta}>
              {activeCoupons.length ? `${activeCoupons.length} ${t.offersAvailable}` : t.tapToViewOffers}
            </Text>
          </View>
          {activeCoupons.length ? (
            <View style={styles.accountQuickPill}>
              <Text style={styles.accountQuickPillText}>{activeCoupons.length}</Text>
            </View>
          ) : null}
        </TouchableOpacity>
        <TouchableOpacity style={styles.accountQuickCard} onPress={onOpenContact}>
          <Text style={styles.accountQuickIcon}>☏</Text>
          <Text style={styles.accountQuickLabel}>{t.helpCenter}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.formCard}>
        <Text style={styles.sectionTitle}>{t.chooseLanguage}</Text>
        <View style={styles.languageRow}>
          <TouchableOpacity
            style={[styles.languageButton, language === 'en' && styles.languageButtonActive]}
            onPress={() => onChangeLanguage('en')}>
            <Text style={styles.languageButtonText}>{t.english}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.languageButton, language === 'hi' && styles.languageButtonActive]}
            onPress={() => onChangeLanguage('hi')}>
            <Text style={styles.languageButtonText}>{t.hindi}</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.formCard}>
        <Text style={styles.sectionTitle}>{t.notifications}</Text>
        <Text style={styles.inputLabel}>{t.pushStatus}</Text>
        <Text style={styles.contactText}>{pushEnabled ? t.enabled : t.disabled}</Text>
        <Text style={styles.inputLabel}>{t.pushToken}</Text>
        <Text selectable style={styles.noticeText}>
          {pushToken || t.unavailable}
        </Text>
        <TouchableOpacity style={styles.secondaryActionFull} onPress={copyPushToken}>
          <Text style={styles.secondaryActionText}>Copy FCM Token</Text>
        </TouchableOpacity>
        {notifications.length ? (
          <View style={styles.notificationList}>
            {notifications.slice(0, 6).map(item => (
              <TouchableOpacity key={item.id} style={styles.notificationCard} onPress={() => onOpenNotification?.(item.id)}>
                <Text style={styles.offerCouponCode}>{item.title}</Text>
                <Text style={styles.noticeText}>{item.body}</Text>
              </TouchableOpacity>
            ))}
          </View>
        ) : null}
      </View>

      <Modal
        visible={offersOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setOffersOpen(false)}>
        <View style={styles.offerModalBackdrop}>
          <View style={styles.offerModalCard}>
            <View style={styles.offerModalHeader}>
              <Text style={styles.offerModalTitle}>{t.coupons}</Text>
              <TouchableOpacity style={styles.offerModalClose} onPress={() => setOffersOpen(false)}>
                <Text style={styles.offerModalCloseText}>{t.close || 'Close'}</Text>
              </TouchableOpacity>
            </View>
            {activeCoupons.length ? (
              activeCoupons.map(item => (
                <View key={item.code} style={styles.offerCouponCard}>
                  <View style={styles.flexOne}>
                    <Text style={styles.offerCouponCode}>{item.code}</Text>
                    <Text style={styles.offerCouponText}>{item.description}</Text>
                    <Text style={styles.offerCouponMeta}>
                      {item.type === 'flat' ? `Flat ${item.value} off` : `${item.value}% off`}
                    </Text>
                  </View>
                  <View style={styles.offerCouponActions}>
                    <TouchableOpacity style={styles.offerApplyButton} onPress={() => onApplyCoupon?.(item.code)}>
                      <Text style={styles.offerApplyButtonText}>{t.applyCoupon}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.offerCopyButton} onPress={() => copyCouponCode(item.code)}>
                      <Text style={styles.offerCopyButtonText}>Copy</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            ) : (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyText}>{t.noActiveCoupons}</Text>
              </View>
            )}
          </View>
        </View>
      </Modal>

      <View style={styles.formCard}>
        <Text style={styles.sectionTitle}>{t.account}</Text>
        <Text style={styles.inputLabel}>{t.fullName}</Text>
        <TextInput
          value={customer.name}
          onChangeText={value => onChangeCustomer({...customer, name: value})}
          placeholder={t.fullName}
          placeholderTextColor="#8D867D"
          style={styles.input}
        />
        <Text style={styles.inputLabel}>{t.phone}</Text>
        <TextInput
          value={customer.phone}
          onChangeText={value => onChangeCustomer({...customer, phone: value})}
          placeholder={t.phone}
          placeholderTextColor="#8D867D"
          style={styles.input}
        />

        <Text style={styles.inputLabel}>{t.password}</Text>
        <TextInput
          value={customer.password}
          onChangeText={value => onChangeCustomer({...customer, password: value})}
          placeholder={t.password}
          placeholderTextColor="#8D867D"
          style={styles.input}
        />

        <TouchableOpacity style={styles.primaryAction} onPress={() => Alert.alert(t.settings, t.saveChanges)}>
          <Text style={styles.primaryActionText}>{t.saveChanges}</Text>
        </TouchableOpacity>

        {latestOrderId && onReorderLatest ? (
          <TouchableOpacity style={styles.secondaryActionFull} onPress={onReorderLatest}>
            <Text style={styles.primaryActionText}>{`${t.reorder} • ${latestOrderId}`}</Text>
          </TouchableOpacity>
        ) : null}

        <TouchableOpacity
          style={styles.secondaryActionFull}
          onPress={() =>
            onChangeCustomer({
              loggedIn: false,
              name: '',
              phone: '',
              password: '',
            })
          }>
          <Text style={styles.secondaryActionText}>{t.logout}</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

export default SettingsScreen;
