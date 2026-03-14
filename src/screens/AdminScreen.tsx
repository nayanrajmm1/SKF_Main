import React, {useEffect, useState} from 'react';
import {Image, ScrollView, Text, TextInput, TouchableOpacity, View} from 'react-native';
import {buildImageSource, formatPrice} from '../services/productService';
import {styles} from '../styles/appStyles';
import {
  AdminTab,
  BannerItem,
  Coupon,
  OfferBroadcast,
  OrderRecord,
  Product,
  ProductOverrideAuditEntry,
  ProductQuestion,
} from '../types/app';

type AdminScreenProps = {
  t: Record<string, string>;
  loggedIn: boolean;
  adminAuthLoading: boolean;
  adminPhoneInput: string;
  adminPasswordInput: string;
  adminPhone: string;
  adminPassword: string;
  categories: string[];
  adminTab: AdminTab;
  products: Product[];
  orders: OrderRecord[];
  banners: BannerItem[];
  coupons: Coupon[];
  totalRevenue: number;
  todayOrdersCount: number;
  todayRevenue: number;
  averageOrderValue: number;
  pendingOrdersCount: number;
  pendingDeliveriesCount: number;
  deliveredOrdersCount: number;
  prebookItemsCount: number;
  awaitingPaymentCount: number;
  receivedPaymentCount: number;
  rejectedPaymentCount: number;
  topBannerEntries: Array<[string, number]>;
  topCouponEntries: Array<[string, number]>;
  dailyOrderTrend: Array<{label: string; orders: number; revenue: number}>;
  filteredOrders: OrderRecord[];
  overrideAuditLog: ProductOverrideAuditEntry[];
  adminOrderPhoneFilter: string;
  adminOrderStatusFilter: 'all' | OrderRecord['status'];
  adminPaymentStatusFilter: 'all' | OrderRecord['paymentStatus'];
  adminOrderDateFrom: string;
  adminOrderDateTo: string;
  couponCodeInput: string;
  couponTypeInput: 'flat' | 'percent';
  couponValueInput: string;
  couponMinOrderInput: string;
  couponDescriptionInput: string;
  offerTitleInput: string;
  offerBodyInput: string;
  offerTargetTypeInput: 'product' | 'category';
  offerTargetValueInput: string;
  offerShowOnHomeInput: boolean;
  offerBroadcasts: OfferBroadcast[];
  productQuestions: ProductQuestion[];
  editingBannerId: string | null;
  bannerTitleInput: string;
  bannerSubtitleInput: string;
  bannerImageInput: string;
  bannerCategoryInput: string;
  bannerActiveInput: boolean;
  onChangeAdminPhoneInput: (value: string) => void;
  onChangeAdminPasswordInput: (value: string) => void;
  onChangeAdminPhone: (value: string) => void;
  onChangeAdminPassword: (value: string) => void;
  onChangeAdminOrderPhoneFilter: (value: string) => void;
  onChangeAdminOrderStatusFilter: (value: 'all' | OrderRecord['status']) => void;
  onChangeAdminPaymentStatusFilter: (value: 'all' | OrderRecord['paymentStatus']) => void;
  onChangeAdminOrderDateFrom: (value: string) => void;
  onChangeAdminOrderDateTo: (value: string) => void;
  onLogin: () => void;
  onRefreshProducts: () => void;
  onExportOrders: () => void;
  onExportReviews: () => void;
  onExportPrebook: () => void;
  onTabChange: (tab: AdminTab) => void;
  onChangeCouponCodeInput: (value: string) => void;
  onChangeCouponTypeInput: (value: 'flat' | 'percent') => void;
  onChangeCouponValueInput: (value: string) => void;
  onChangeCouponMinOrderInput: (value: string) => void;
  onChangeCouponDescriptionInput: (value: string) => void;
  onChangeOfferTitleInput: (value: string) => void;
  onChangeOfferBodyInput: (value: string) => void;
  onChangeOfferTargetTypeInput: (value: 'product' | 'category') => void;
  onChangeOfferTargetValueInput: (value: string) => void;
  onToggleOfferShowOnHomeInput: () => void;
  onSaveCoupon: () => void;
  onDeleteCoupon: (code: string) => void;
  onEditBanner: (bannerId: string) => void;
  onDeleteBanner: (bannerId: string) => void;
  onMoveBanner: (bannerId: string, direction: 'up' | 'down') => void;
  onUpdateOrderStatus: (orderId: string, status: OrderRecord['status']) => void;
  onUpdatePaymentStatus: (orderId: string, status: OrderRecord['paymentStatus']) => void;
  onToggleProductOverride: (productId: string, field: 'featured' | 'newLaunch' | 'bestSeller' | 'isVisible') => void;
  onUpdateProductPricing: (productId: string, sellingPrice: number, mrp: number) => void;
  onChangeBannerTitleInput: (value: string) => void;
  onChangeBannerSubtitleInput: (value: string) => void;
  onChangeBannerImageInput: (value: string) => void;
  onChangeBannerCategoryInput: (value: string) => void;
  onToggleBannerActiveInput: () => void;
  onSaveBanner: () => void;
  onPublishOffer: () => void;
  onSubmitQuestionAnswer: (questionId: string, answer: string) => void;
};

function formatStatusLabel(value: string) {
  return value.replace(/_/g, ' ');
}

function ProductAdminCard({
  item,
  t,
  onToggleProductOverride,
  onUpdateProductPricing,
}: {
  item: Product;
  t: Record<string, string>;
  onToggleProductOverride: (productId: string, field: 'featured' | 'newLaunch' | 'bestSeller' | 'isVisible') => void;
  onUpdateProductPricing: (productId: string, sellingPrice: number, mrp: number) => void;
}) {
  const [sellingPriceInput, setSellingPriceInput] = useState(String(item.sellingPrice));
  const [mrpInput, setMrpInput] = useState(String(item.mrp));

  useEffect(() => {
    setSellingPriceInput(String(item.sellingPrice));
    setMrpInput(String(item.mrp));
  }, [item.mrp, item.sellingPrice]);

  return (
    <View style={styles.adminListCard}>
      <Image source={buildImageSource(item.images[0], 'thumb')} style={styles.adminThumb} resizeMode="cover" />
      <View style={styles.adminListInfo}>
        <Text style={styles.adminItemTitle} numberOfLines={2}>
          {item.name}
        </Text>
        <Text style={styles.adminItemMeta}>
          {item.category} • {formatPrice(item.sellingPrice)} • #{item.displayOrder}
        </Text>
        <View style={styles.adminInlineFields}>
          <View style={styles.adminInlineField}>
            <Text style={styles.adminItemMeta}>{t.sellingPriceLabel}</Text>
            <TextInput
              value={sellingPriceInput}
              onChangeText={setSellingPriceInput}
              keyboardType="numeric"
              style={styles.adminInlineInput}
              placeholder={t.value}
              placeholderTextColor="#8D867D"
            />
          </View>
          <View style={styles.adminInlineField}>
            <Text style={styles.adminItemMeta}>{t.mrpLabel}</Text>
            <TextInput
              value={mrpInput}
              onChangeText={setMrpInput}
              keyboardType="numeric"
              style={styles.adminInlineInput}
              placeholder={t.value}
              placeholderTextColor="#8D867D"
            />
          </View>
          <TouchableOpacity
            style={styles.adminActionButton}
            onPress={() => onUpdateProductPricing(item.id, Number(sellingPriceInput), Number(mrpInput))}>
            <Text style={styles.adminActionButtonText}>{t.savePricing}</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.adminActionRow}>
          <TouchableOpacity style={styles.adminActionButton} onPress={() => onToggleProductOverride(item.id, 'featured')}>
            <Text style={styles.adminActionButtonText}>{`${t.featuredToggle}: ${item.featured ? 'On' : 'Off'}`}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.adminActionButton} onPress={() => onToggleProductOverride(item.id, 'newLaunch')}>
            <Text style={styles.adminActionButtonText}>{`${t.newToggle}: ${item.newLaunch ? 'On' : 'Off'}`}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.adminActionButton} onPress={() => onToggleProductOverride(item.id, 'bestSeller')}>
            <Text style={styles.adminActionButtonText}>{`${t.bestToggle}: ${item.bestSeller ? 'On' : 'Off'}`}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.adminActionButton} onPress={() => onToggleProductOverride(item.id, 'isVisible')}>
            <Text style={styles.adminActionButtonText}>{`${t.visibleToggle}: ${item.isVisible ? 'On' : 'Off'}`}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

function QuestionAdminCard({
  item,
  t,
  onSubmitAnswer,
}: {
  item: ProductQuestion;
  t: Record<string, string>;
  onSubmitAnswer: (questionId: string, answer: string) => void;
}) {
  const [answerInput, setAnswerInput] = useState(item.answer || '');

  useEffect(() => {
    setAnswerInput(item.answer || '');
  }, [item.answer]);

  return (
    <View style={styles.adminListCard}>
      <View style={styles.adminListInfo}>
        <Text style={styles.adminItemTitle}>{item.productName}</Text>
        <Text style={styles.adminItemMeta}>
          {`${t.askedBy} ${item.customerName || t.customerLabel}${item.customerPhone ? ` • ${item.customerPhone}` : ''}`}
        </Text>
        <Text style={styles.noticeText}>{item.question}</Text>
        <TextInput
          value={answerInput}
          onChangeText={setAnswerInput}
          placeholder={t.answerPlaceholder}
          placeholderTextColor="#8D867D"
          multiline
          style={[styles.input, styles.textArea, styles.adminQuestionAnswerInput]}
        />
        <TouchableOpacity
          style={styles.primaryAction}
          onPress={() => {
            const trimmed = answerInput.trim();
            if (!trimmed) return;
            onSubmitAnswer(item.id, trimmed);
          }}>
          <Text style={styles.primaryActionText}>{t.submitAnswer}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

export function AdminScreen(props: AdminScreenProps) {
  const {
    t,
    loggedIn,
    adminAuthLoading,
    adminPhoneInput,
    adminPasswordInput,
    adminPhone,
    adminPassword,
    categories,
    adminTab,
    products,
    orders,
    banners,
    coupons,
    totalRevenue,
    todayOrdersCount,
    todayRevenue,
    averageOrderValue,
    pendingOrdersCount,
    pendingDeliveriesCount,
    deliveredOrdersCount,
    prebookItemsCount,
    awaitingPaymentCount,
    receivedPaymentCount,
    rejectedPaymentCount,
    topBannerEntries,
    topCouponEntries,
    dailyOrderTrend,
    filteredOrders,
    overrideAuditLog,
    adminOrderPhoneFilter,
    adminOrderStatusFilter,
    adminPaymentStatusFilter,
    adminOrderDateFrom,
    adminOrderDateTo,
    couponCodeInput,
    couponTypeInput,
    couponValueInput,
    couponMinOrderInput,
    couponDescriptionInput,
    offerTitleInput,
    offerBodyInput,
    offerTargetTypeInput,
    offerTargetValueInput,
    offerShowOnHomeInput,
    offerBroadcasts,
    productQuestions,
    editingBannerId,
    bannerTitleInput,
    bannerSubtitleInput,
    bannerImageInput,
    bannerCategoryInput,
    bannerActiveInput,
    onChangeAdminPhoneInput,
    onChangeAdminPasswordInput,
    onChangeAdminPhone,
    onChangeAdminPassword,
    onChangeAdminOrderPhoneFilter,
    onChangeAdminOrderStatusFilter,
    onChangeAdminPaymentStatusFilter,
    onChangeAdminOrderDateFrom,
    onChangeAdminOrderDateTo,
    onLogin,
    onRefreshProducts,
    onExportOrders,
    onExportReviews,
    onExportPrebook,
    onTabChange,
    onChangeCouponCodeInput,
    onChangeCouponTypeInput,
    onChangeCouponValueInput,
    onChangeCouponMinOrderInput,
    onChangeCouponDescriptionInput,
    onChangeOfferTitleInput,
    onChangeOfferBodyInput,
    onChangeOfferTargetTypeInput,
    onChangeOfferTargetValueInput,
    onToggleOfferShowOnHomeInput,
    onSaveCoupon,
    onDeleteCoupon,
    onEditBanner,
    onDeleteBanner,
    onMoveBanner,
    onUpdateOrderStatus,
    onUpdatePaymentStatus,
    onToggleProductOverride,
    onUpdateProductPricing,
    onChangeBannerTitleInput,
    onChangeBannerSubtitleInput,
    onChangeBannerImageInput,
    onChangeBannerCategoryInput,
    onToggleBannerActiveInput,
    onSaveBanner,
    onPublishOffer,
    onSubmitQuestionAnswer,
  } = props;
  const maxTrendRevenue = Math.max(...dailyOrderTrend.map(item => item.revenue), 0);
  const [showUnansweredOnly, setShowUnansweredOnly] = useState(true);
  const productTargetMatches = React.useMemo(() => {
    const query = offerTargetValueInput.trim().toLowerCase();
    return products
      .filter(item => !query || item.name.toLowerCase().includes(query) || item.id.toLowerCase().includes(query))
      .slice(0, 8);
  }, [offerTargetValueInput, products]);
  const visibleProductQuestions = React.useMemo(
    () => (showUnansweredOnly ? productQuestions.filter(item => !item.answer?.trim()) : productQuestions),
    [productQuestions, showUnansweredOnly],
  );

  if (!loggedIn) {
    return (
      <ScrollView style={styles.flexOne} contentContainerStyle={styles.screenContent} showsVerticalScrollIndicator={false}>
        <Text style={styles.sectionTitle}>{t.admin}</Text>
        <View style={styles.formCard}>
          <Text style={styles.inputLabel}>{t.phone}</Text>
          <TextInput
            value={adminPhoneInput}
            onChangeText={onChangeAdminPhoneInput}
            placeholder={t.phone}
            placeholderTextColor="#8D867D"
            style={styles.input}
          />

          <Text style={styles.inputLabel}>{t.password}</Text>
          <TextInput
            value={adminPasswordInput}
            onChangeText={onChangeAdminPasswordInput}
            placeholder={t.password}
            placeholderTextColor="#8D867D"
            secureTextEntry
            style={styles.input}
          />

          <TouchableOpacity style={styles.primaryAction} onPress={onLogin}>
            <Text style={styles.primaryActionText}>{adminAuthLoading ? t.adminLoading : t.login}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={styles.flexOne} contentContainerStyle={styles.screenContent} showsVerticalScrollIndicator={false}>
      <Text style={styles.sectionTitle}>{t.admin}</Text>
      <View style={styles.adminTabRow}>
        <TouchableOpacity
          style={[styles.adminTabButton, adminTab === 'orders' && styles.adminTabButtonActive]}
          onPress={() => onTabChange('orders')}>
          <Text style={styles.adminTabText}>{t.orderManagement}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.adminTabButton, adminTab === 'payments' && styles.adminTabButtonActive]}
          onPress={() => onTabChange('payments')}>
          <Text style={styles.adminTabText}>{t.paymentVerification}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.adminTabButton, adminTab === 'banners' && styles.adminTabButtonActive]}
          onPress={() => onTabChange('banners')}>
          <Text style={styles.adminTabText}>{t.banners}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.adminTabButton, adminTab === 'offers' && styles.adminTabButtonActive]}
          onPress={() => onTabChange('offers')}>
          <Text style={styles.adminTabText}>{t.offers}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.adminTabButton, adminTab === 'questions' && styles.adminTabButtonActive]}
          onPress={() => onTabChange('questions')}>
          <Text style={styles.adminTabText}>{t.questions}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.adminTabButton, adminTab === 'insights' && styles.adminTabButtonActive]}
          onPress={() => onTabChange('insights')}>
          <Text style={styles.adminTabText}>{t.insights}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.adminTabButton, adminTab === 'settings' && styles.adminTabButtonActive]}
          onPress={() => onTabChange('settings')}>
          <Text style={styles.adminTabText}>{t.adminSettings}</Text>
        </TouchableOpacity>
      </View>

      {adminTab === 'orders' ? (
        <View style={styles.formCard}>
          <Text style={styles.sectionTitle}>{t.orderFilters}</Text>
          <TextInput
            value={adminOrderPhoneFilter}
            onChangeText={onChangeAdminOrderPhoneFilter}
            placeholder={t.phoneSearch}
            placeholderTextColor="#8D867D"
            keyboardType="phone-pad"
            style={styles.input}
          />
          <View style={styles.adminFilterChipRow}>
            {(['all', 'pending', 'confirmed', 'out_for_delivery', 'delivered', 'cancelled'] as const).map(status => (
              <TouchableOpacity
                key={status}
                style={[styles.adminFilterChip, adminOrderStatusFilter === status && styles.adminFilterChipActive]}
                onPress={() => onChangeAdminOrderStatusFilter(status)}>
                <Text style={styles.adminFilterChipText}>{status === 'all' ? t.allStatuses : formatStatusLabel(status)}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={styles.adminFilterChipRow}>
            {(['all', 'pending', 'submitted', 'received', 'rejected'] as const).map(status => (
              <TouchableOpacity
                key={`payment_${status}`}
                style={[styles.adminFilterChip, adminPaymentStatusFilter === status && styles.adminFilterChipActive]}
                onPress={() => onChangeAdminPaymentStatusFilter(status)}>
                <Text style={styles.adminFilterChipText}>{status === 'all' ? t.allPaymentStatuses : status}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <TextInput
            value={adminOrderDateFrom}
            onChangeText={onChangeAdminOrderDateFrom}
            placeholder={`${t.dateFrom} (YYYY-MM-DD)`}
            placeholderTextColor="#8D867D"
            style={styles.input}
          />
          <TextInput
            value={adminOrderDateTo}
            onChangeText={onChangeAdminOrderDateTo}
            placeholder={`${t.dateTo} (YYYY-MM-DD)`}
            placeholderTextColor="#8D867D"
            style={styles.input}
          />

          {filteredOrders.map(order => (
            <View key={order.id} style={styles.adminListCard}>
              <View style={styles.adminListInfo}>
                <Text style={styles.adminItemTitle}>{order.id}</Text>
                <Text style={styles.adminItemMeta}>
                  {order.customerName} • {order.phone}
                </Text>
                <Text style={styles.adminItemMeta}>
                  {formatStatusLabel(order.status)} • {order.paymentStatus} • {order.paymentMode} • {order.fulfillmentMode}
                </Text>
                <Text style={styles.adminItemMeta}>{formatPrice(order.total)}</Text>
                <View style={styles.adminActionRow}>
                  {(['pending', 'confirmed', 'out_for_delivery', 'delivered', 'cancelled'] as const).map(status => (
                    <TouchableOpacity key={status} style={styles.adminActionButton} onPress={() => onUpdateOrderStatus(order.id, status)}>
                      <Text style={styles.adminActionButtonText}>{formatStatusLabel(status)}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </View>
          ))}
        </View>
      ) : null}

      {adminTab === 'payments' ? (
        <View style={styles.formCard}>
          <Text style={styles.sectionTitle}>{t.paymentVerification}</Text>
          <Text style={styles.noticeText}>{t.paymentVerificationHint}</Text>
          <View style={styles.metricGrid}>
            <View style={styles.metricCard}>
              <Text style={styles.metricLabel}>{t.awaitingPayments}</Text>
              <Text style={styles.metricValue}>{awaitingPaymentCount}</Text>
            </View>
            <View style={styles.metricCard}>
              <Text style={styles.metricLabel}>{t.receivedPayments}</Text>
              <Text style={styles.metricValue}>{receivedPaymentCount}</Text>
            </View>
            <View style={styles.metricCard}>
              <Text style={styles.metricLabel}>{t.rejectedPayments}</Text>
              <Text style={styles.metricValue}>{rejectedPaymentCount}</Text>
            </View>
          </View>
          <TextInput
            value={adminOrderPhoneFilter}
            onChangeText={onChangeAdminOrderPhoneFilter}
            placeholder={t.phoneSearch}
            placeholderTextColor="#8D867D"
            keyboardType="phone-pad"
            style={styles.input}
          />
          <View style={styles.adminFilterChipRow}>
            {(['all', 'pending', 'submitted', 'received', 'rejected'] as const).map(status => (
              <TouchableOpacity
                key={status}
                style={[styles.adminFilterChip, adminPaymentStatusFilter === status && styles.adminFilterChipActive]}
                onPress={() => onChangeAdminPaymentStatusFilter(status)}>
                <Text style={styles.adminFilterChipText}>{status === 'all' ? t.allPaymentStatuses : status}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {filteredOrders.map(order => (
            <View key={`${order.id}_payment`} style={styles.adminListCard}>
              <View style={styles.adminListInfo}>
                <Text style={styles.adminItemTitle}>{order.id}</Text>
                <Text style={styles.adminItemMeta}>
                  {order.customerName} • {order.phone}
                </Text>
                <Text style={styles.adminItemMeta}>
                  {t.paymentMode}: {order.paymentMode} • {t.paymentStatus}: {order.paymentStatus}
                </Text>
                <Text style={styles.adminItemMeta}>
                  {t.status}: {order.status} • {formatPrice(order.total)}
                </Text>
                <View style={styles.adminActionRow}>
                  <TouchableOpacity style={styles.adminActionButton} onPress={() => onUpdatePaymentStatus(order.id, 'received')}>
                    <Text style={styles.adminActionButtonText}>{t.markPaymentReceived}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.adminActionButton} onPress={() => onUpdatePaymentStatus(order.id, 'rejected')}>
                    <Text style={styles.adminActionButtonText}>{t.markPaymentRejected}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.adminActionButton} onPress={() => onUpdatePaymentStatus(order.id, 'submitted')}>
                    <Text style={styles.adminActionButtonText}>{t.markAwaitingConfirmation}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          ))}
        </View>
      ) : null}

      {adminTab === 'offers' ? (
        <View style={styles.formCard}>
          <Text style={styles.sectionTitle}>{t.offers}</Text>
          <Text style={styles.noticeText}>{t.offerBroadcastHint}</Text>

          <Text style={styles.inputLabel}>{t.title}</Text>
          <TextInput
            value={offerTitleInput}
            onChangeText={onChangeOfferTitleInput}
            placeholder={t.title}
            placeholderTextColor="#8D867D"
            style={styles.input}
          />

          <Text style={styles.inputLabel}>{t.message}</Text>
          <TextInput
            value={offerBodyInput}
            onChangeText={onChangeOfferBodyInput}
            placeholder={t.message}
            placeholderTextColor="#8D867D"
            multiline
            style={[styles.input, styles.textArea]}
          />

          <Text style={styles.inputLabel}>{t.category}</Text>
          <View style={styles.fulfillmentRow}>
            <TouchableOpacity
              style={[styles.fulfillmentButton, offerTargetTypeInput === 'category' && styles.fulfillmentButtonActive]}
              onPress={() => onChangeOfferTargetTypeInput('category')}>
              <Text style={styles.fulfillmentButtonText}>{t.category}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.fulfillmentButton, offerTargetTypeInput === 'product' && styles.fulfillmentButtonActive]}
              onPress={() => onChangeOfferTargetTypeInput('product')}>
              <Text style={styles.fulfillmentButtonText}>{t.products}</Text>
            </TouchableOpacity>
          </View>

          {offerTargetTypeInput === 'category' ? (
            <>
              <Text style={styles.inputLabel}>{t.category}</Text>
              <View style={styles.adminFilterChipRow}>
                {categories.map(category => (
                  <TouchableOpacity
                    key={category}
                    style={[styles.adminFilterChip, offerTargetValueInput === category && styles.adminFilterChipActive]}
                    onPress={() => onChangeOfferTargetValueInput(category)}>
                    <Text style={styles.adminFilterChipText}>{category}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          ) : (
            <>
              <TextInput
                value={offerTargetValueInput}
                onChangeText={onChangeOfferTargetValueInput}
                placeholder={t.offerTargetProductHint}
                placeholderTextColor="#8D867D"
                style={styles.input}
              />
              <View style={styles.noticeCard}>
                <Text style={styles.noticeText}>{t.offerTargetPickerHint}</Text>
              </View>
              {productTargetMatches.map(item => (
                <TouchableOpacity
                  key={item.id}
                  style={styles.secondaryActionFull}
                  onPress={() => onChangeOfferTargetValueInput(item.id)}>
                  <Text style={styles.secondaryActionText}>{item.name}</Text>
                </TouchableOpacity>
              ))}
            </>
          )}

          <TouchableOpacity style={styles.secondaryActionFull} onPress={onToggleOfferShowOnHomeInput}>
            <Text style={styles.secondaryActionText}>{`${t.showOnHomeCampaign}: ${offerShowOnHomeInput ? t.enabled : t.disabled}`}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.primaryAction} onPress={onPublishOffer}>
            <Text style={styles.primaryActionText}>{t.publishOffer}</Text>
          </TouchableOpacity>

          {offerBroadcasts.map(item => (
            <View key={item.id} style={styles.adminListCard}>
              <View style={styles.adminListInfo}>
                <Text style={styles.adminItemTitle}>{item.title}</Text>
                <Text style={styles.adminItemMeta}>{new Date(item.createdAtMs).toLocaleString()}</Text>
                {item.targetValue ? (
                  <Text style={styles.adminItemMeta}>{`${item.targetType}: ${item.targetValue}`}</Text>
                ) : null}
                {item.showOnHome ? <Text style={styles.adminItemMeta}>{t.showOnHomeCampaign}</Text> : null}
                <Text style={styles.noticeText}>{item.body}</Text>
              </View>
            </View>
          ))}
        </View>
      ) : null}

      {adminTab === 'questions' ? (
        <View style={styles.formCard}>
          <Text style={styles.sectionTitle}>{t.questions}</Text>
          <View style={styles.fulfillmentRow}>
            <TouchableOpacity
              style={[styles.fulfillmentButton, showUnansweredOnly && styles.fulfillmentButtonActive]}
              onPress={() => setShowUnansweredOnly(true)}>
              <Text style={styles.fulfillmentButtonText}>{t.unansweredOnly}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.fulfillmentButton, !showUnansweredOnly && styles.fulfillmentButtonActive]}
              onPress={() => setShowUnansweredOnly(false)}>
              <Text style={styles.fulfillmentButtonText}>{t.allQuestions}</Text>
            </TouchableOpacity>
          </View>

          {visibleProductQuestions.length ? (
            visibleProductQuestions.map(item => (
              <QuestionAdminCard
                key={item.id}
                item={item}
                t={t}
                onSubmitAnswer={onSubmitQuestionAnswer}
              />
            ))
          ) : (
            <Text style={styles.noticeText}>{t.noQuestionsYet}</Text>
          )}
        </View>
      ) : null}

      {adminTab === 'banners' ? (
        <View style={styles.formCard}>
          <Text style={styles.inputLabel}>{t.title}</Text>
          <TextInput
            value={bannerTitleInput}
            onChangeText={onChangeBannerTitleInput}
            placeholder={t.title}
            placeholderTextColor="#8D867D"
            style={styles.input}
          />

          <Text style={styles.inputLabel}>{t.subtitle}</Text>
          <TextInput
            value={bannerSubtitleInput}
            onChangeText={onChangeBannerSubtitleInput}
            placeholder={t.subtitle}
            placeholderTextColor="#8D867D"
            style={styles.input}
          />

          <Text style={styles.inputLabel}>{t.image}</Text>
          <TextInput
            value={bannerImageInput}
            onChangeText={onChangeBannerImageInput}
            placeholder={t.image}
            placeholderTextColor="#8D867D"
            style={styles.input}
          />

          <Text style={styles.inputLabel}>{t.category}</Text>
          <TextInput
            value={bannerCategoryInput}
            onChangeText={onChangeBannerCategoryInput}
            placeholder={t.category}
            placeholderTextColor="#8D867D"
            style={styles.input}
          />

          <TouchableOpacity style={styles.secondaryActionFull} onPress={onToggleBannerActiveInput}>
            <Text style={styles.secondaryActionText}>{`${t.active}: ${bannerActiveInput ? 'Yes' : 'No'}`}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.primaryAction} onPress={onSaveBanner}>
            <Text style={styles.primaryActionText}>{editingBannerId ? t.edit : t.save}</Text>
          </TouchableOpacity>

          {banners.map(item => (
            <View key={item.id} style={styles.adminListCard}>
              <Image source={buildImageSource(item.image, 'thumb')} style={styles.adminThumb} resizeMode="cover" />
              <View style={styles.adminListInfo}>
                <Text style={styles.adminItemTitle} numberOfLines={2}>
                  {item.title}
                </Text>
                <Text style={styles.adminItemMeta}>
                  {item.category} • #{item.displayOrder}
                </Text>
                <View style={styles.adminActionRow}>
                  <TouchableOpacity style={styles.adminActionButton} onPress={() => onEditBanner(item.id)}>
                    <Text style={styles.adminActionButtonText}>{t.edit}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.adminActionButton} onPress={() => onMoveBanner(item.id, 'up')}>
                    <Text style={styles.adminActionButtonText}>{t.moveUp}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.adminActionButton} onPress={() => onMoveBanner(item.id, 'down')}>
                    <Text style={styles.adminActionButtonText}>{t.moveDown}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.adminActionButton} onPress={() => onDeleteBanner(item.id)}>
                    <Text style={styles.adminActionButtonText}>{t.delete}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          ))}
        </View>
      ) : null}

      {adminTab === 'insights' ? (
        <View style={styles.formCard}>
          <View style={styles.metricGrid}>
            <View style={styles.metricCard}>
              <Text style={styles.metricLabel}>{t.totalOrders}</Text>
              <Text style={styles.metricValue}>{orders.length}</Text>
            </View>
            <View style={styles.metricCard}>
              <Text style={styles.metricLabel}>{t.todayOrders}</Text>
              <Text style={styles.metricValue}>{todayOrdersCount}</Text>
            </View>
            <View style={styles.metricCard}>
              <Text style={styles.metricLabel}>{t.totalRevenue}</Text>
              <Text style={styles.metricValue}>{formatPrice(totalRevenue)}</Text>
            </View>
            <View style={styles.metricCard}>
              <Text style={styles.metricLabel}>{t.todayRevenue}</Text>
              <Text style={styles.metricValue}>{formatPrice(todayRevenue)}</Text>
            </View>
            <View style={styles.metricCard}>
              <Text style={styles.metricLabel}>{t.avgOrderValue}</Text>
              <Text style={styles.metricValue}>{formatPrice(averageOrderValue)}</Text>
            </View>
            <View style={styles.metricCard}>
              <Text style={styles.metricLabel}>{t.pendingOrders}</Text>
              <Text style={styles.metricValue}>{pendingOrdersCount}</Text>
            </View>
            <View style={styles.metricCard}>
              <Text style={styles.metricLabel}>{t.pendingDeliveries}</Text>
              <Text style={styles.metricValue}>{pendingDeliveriesCount}</Text>
            </View>
            <View style={styles.metricCard}>
              <Text style={styles.metricLabel}>{t.deliveredOrders}</Text>
              <Text style={styles.metricValue}>{deliveredOrdersCount}</Text>
            </View>
            <View style={styles.metricCard}>
              <Text style={styles.metricLabel}>{t.preBookDemand}</Text>
              <Text style={styles.metricValue}>{prebookItemsCount}</Text>
            </View>
            <View style={styles.metricCard}>
              <Text style={styles.metricLabel}>{t.totalCoupons}</Text>
              <Text style={styles.metricValue}>{coupons.filter(item => item.active).length}</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.primaryAction} onPress={onExportOrders}>
            <Text style={styles.primaryActionText}>{t.exportOrders}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondaryActionFull} onPress={onExportReviews}>
            <Text style={styles.secondaryActionText}>{t.exportReviews}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondaryActionFull} onPress={onExportPrebook}>
            <Text style={styles.secondaryActionText}>{t.exportPrebook}</Text>
          </TouchableOpacity>
          {topBannerEntries.length ? (
            <View style={styles.sectionWrap}>
              <Text style={styles.sectionTitle}>{t.bannerAnalytics}</Text>
              {topBannerEntries.map(([bannerId, count]) => (
                <Text key={bannerId} style={styles.contactText}>{`${bannerId}: ${count}`}</Text>
              ))}
            </View>
          ) : null}
          {topCouponEntries.length ? (
            <View style={styles.sectionWrap}>
              <Text style={styles.sectionTitle}>{t.couponAnalytics}</Text>
              {topCouponEntries.map(([couponCode, count]) => (
                <Text key={couponCode} style={styles.contactText}>{`${couponCode}: ${count}`}</Text>
              ))}
            </View>
          ) : null}
          {dailyOrderTrend.length ? (
            <View style={styles.sectionWrap}>
              <Text style={styles.sectionTitle}>{t.recentPerformance}</Text>
              {dailyOrderTrend.map(item => (
                <View key={item.label} style={styles.trendRow}>
                  <View style={styles.trendLabelCol}>
                    <Text style={styles.adminItemTitle}>{item.label}</Text>
                    <Text style={styles.adminItemMeta}>{`${item.orders} ${t.orders}`}</Text>
                  </View>
                  <View style={styles.trendBarTrack}>
                    <View
                      style={[
                        styles.trendBarFill,
                        {
                          width: `${Math.max(
                            10,
                            Math.min(100, maxTrendRevenue > 0 ? (item.revenue / maxTrendRevenue) * 100 : 10),
                          )}%`,
                        },
                      ]}
                    />
                  </View>
                  <Text style={styles.trendValueText}>{formatPrice(item.revenue)}</Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}

      {adminTab === 'settings' ? (
        <View style={styles.formCard}>
          <Text style={styles.noticeText}>{t.adminAuthManaged}</Text>
          <Text style={[styles.inputLabel, styles.inputLabelSpaced]}>{t.adminPhone}</Text>
          <TextInput
            value={adminPhone}
            onChangeText={onChangeAdminPhone}
            placeholder={t.adminPhone}
            placeholderTextColor="#8D867D"
            style={styles.input}
          />

          <Text style={styles.inputLabel}>{t.adminPassword}</Text>
          <TextInput
            value={adminPassword}
            onChangeText={onChangeAdminPassword}
            placeholder={t.adminPassword}
            placeholderTextColor="#8D867D"
            style={styles.input}
          />

          <Text style={styles.sectionTitle}>{t.couponManagement}</Text>
          <Text style={styles.inputLabel}>{t.code}</Text>
          <TextInput
            value={couponCodeInput}
            onChangeText={onChangeCouponCodeInput}
            placeholder={t.code}
            placeholderTextColor="#8D867D"
            style={styles.input}
            autoCapitalize="characters"
          />

          <Text style={styles.inputLabel}>{t.type}</Text>
          <View style={styles.fulfillmentRow}>
            <TouchableOpacity
              style={[styles.fulfillmentButton, couponTypeInput === 'flat' && styles.fulfillmentButtonActive]}
              onPress={() => onChangeCouponTypeInput('flat')}>
              <Text style={styles.fulfillmentButtonText}>{t.flat}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.fulfillmentButton, couponTypeInput === 'percent' && styles.fulfillmentButtonActive]}
              onPress={() => onChangeCouponTypeInput('percent')}>
              <Text style={styles.fulfillmentButtonText}>{t.percent}</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.inputLabel}>{t.value}</Text>
          <TextInput
            value={couponValueInput}
            onChangeText={onChangeCouponValueInput}
            placeholder={t.value}
            placeholderTextColor="#8D867D"
            keyboardType="numeric"
            style={styles.input}
          />

          <Text style={styles.inputLabel}>{t.minOrderValue}</Text>
          <TextInput
            value={couponMinOrderInput}
            onChangeText={onChangeCouponMinOrderInput}
            placeholder={t.minOrderValue}
            placeholderTextColor="#8D867D"
            keyboardType="numeric"
            style={styles.input}
          />

          <Text style={styles.inputLabel}>{t.description}</Text>
          <TextInput
            value={couponDescriptionInput}
            onChangeText={onChangeCouponDescriptionInput}
            placeholder={t.description}
            placeholderTextColor="#8D867D"
            style={styles.input}
          />

          <TouchableOpacity style={styles.primaryAction} onPress={onSaveCoupon}>
            <Text style={styles.primaryActionText}>{t.save}</Text>
          </TouchableOpacity>

          {coupons.map(item => (
            <View key={item.code} style={styles.adminListCard}>
              <View style={styles.adminListInfo}>
                <Text style={styles.adminItemTitle}>{item.code}</Text>
                <Text style={styles.adminItemMeta}>
                  {item.type} • {item.value} • min {formatPrice(item.minOrderValue)}
                </Text>
                <Text style={styles.adminItemMeta}>{item.description}</Text>
              </View>
              <TouchableOpacity style={styles.secondaryActionFull} onPress={() => onDeleteCoupon(item.code)}>
                <Text style={styles.secondaryActionText}>{t.remove}</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      ) : null}
    </ScrollView>
  );
}
