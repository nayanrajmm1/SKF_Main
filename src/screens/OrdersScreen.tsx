import React from 'react';
import {Image, ScrollView, Text, TextInput, TouchableOpacity, View} from 'react-native';
import {formatPrice} from '../services/productService';
import {styles} from '../styles/appStyles';
import {OrderRecord, Product} from '../types/app';

function formatStatusLabel(value: string) {
  return value.replace(/_/g, ' ');
}

type OrdersScreenProps = {
  orders: OrderRecord[];
  emptyText: string;
  t: Record<string, string>;
  reviewProductId: string | null;
  reviewRating: number;
  reviewComment: string;
  reviewPhotoUri: string | null;
  onChangeReviewRating: (value: number) => void;
  onChangeReviewComment: (value: string) => void;
  onPickReviewPhoto: () => void;
  onRemoveReviewPhoto: () => void;
  onStartReview: (product: Product) => void;
  onSubmitReview: (order: OrderRecord, product: Product) => void;
  onReorder: (order: OrderRecord) => void;
  onSupport: (order: OrderRecord) => void;
};

export function OrdersScreen({
  orders,
  emptyText,
  t,
  reviewProductId,
  reviewRating,
  reviewComment,
  reviewPhotoUri,
  onChangeReviewRating,
  onChangeReviewComment,
  onPickReviewPhoto,
  onRemoveReviewPhoto,
  onStartReview,
  onSubmitReview,
  onReorder,
  onSupport,
}: OrdersScreenProps) {
  const statusToneStyle = (status: OrderRecord['status']) =>
    status === 'delivered'
      ? styles.orderStatusDelivered
      : status === 'confirmed' || status === 'out_for_delivery'
        ? styles.orderStatusConfirmed
        : status === 'cancelled'
          ? styles.orderStatusCancelled
          : styles.orderStatusPending;

  const paymentToneStyle = (status: OrderRecord['paymentStatus']) =>
    status === 'received'
      ? styles.orderStatusConfirmed
      : status === 'rejected'
        ? styles.orderStatusCancelled
        : styles.orderStatusPending;

  return (
    <ScrollView
      style={styles.flexOne}
      contentContainerStyle={styles.screenContent}
      showsVerticalScrollIndicator={false}>
      <Text style={styles.sectionTitle}>{t.orders}</Text>
      {orders.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyStateIcon}>🧾</Text>
          <Text style={styles.emptyText}>{emptyText}</Text>
          <Text style={styles.emptyStateHint}>{'Your placed orders and updates will appear here.'}</Text>
        </View>
      ) : (
        orders.map(order => (
          <View key={order.id} style={styles.formCard}>
            <Text style={styles.adminItemTitle}>{order.id}</Text>
            <Text style={styles.adminItemMeta}>{new Date(order.createdAtMs).toLocaleString()}</Text>
            {order.scheduledDateLabel && order.scheduledSlotLabel ? (
              <Text style={styles.adminItemMeta}>{`${t.scheduleFor}: ${order.scheduledDateLabel} • ${order.scheduledSlotLabel}`}</Text>
            ) : null}
            <View style={styles.orderTimelineStack}>
              {[
                ...(order.statusHistory?.length
                  ? order.statusHistory.map(entry => ({kind: 'order' as const, label: `${t.status}: ${formatStatusLabel(entry.status)}`, atMs: entry.atMs}))
                  : [{kind: 'order' as const, label: `${t.status}: ${formatStatusLabel(order.status)}`, atMs: order.createdAtMs}]),
                ...(order.paymentStatusHistory?.length
                  ? order.paymentStatusHistory.map(entry => ({kind: 'payment' as const, label: `${t.paymentStatus}: ${entry.status}`, atMs: entry.atMs}))
                  : [{kind: 'payment' as const, label: `${t.paymentStatus}: ${order.paymentStatus}`, atMs: order.createdAtMs}]),
              ]
                .sort((a, b) => a.atMs - b.atMs)
                .map((entry, index, list) => (
                <View key={`${order.id}_${entry.kind}_${entry.atMs}_${index}`} style={styles.orderTimelineStackRow}>
                  <View style={styles.orderTimelineStackRail}>
                    <View
                      style={[
                        styles.orderTimelineDot,
                        styles.orderTimelineDotActive,
                        entry.label.includes('cancelled') && styles.orderTimelineDotCancelled,
                      ]}
                    />
                    {index < list.length - 1 ? <View style={styles.orderTimelineStackLine} /> : null}
                  </View>
                  <View style={styles.flexOne}>
                    <View
                      style={[
                        styles.orderStatusChip,
                        entry.kind === 'payment'
                          ? paymentToneStyle(order.paymentStatus)
                          : statusToneStyle(order.status),
                      ]}>
                      <Text style={styles.orderStatusChipText}>{entry.label}</Text>
                    </View>
                    <Text style={styles.orderTimelineEntryMeta}>{new Date(entry.atMs).toLocaleString()}</Text>
                  </View>
                </View>
              ))}
            </View>
            <Text style={styles.contactText}>{`${t.status}: ${formatStatusLabel(order.status)}`}</Text>
            <View style={[styles.orderStatusChip, paymentToneStyle(order.paymentStatus)]}>
              <Text style={styles.orderStatusChipText}>{`${t.paymentStatus}: ${order.paymentStatus}`}</Text>
            </View>
            {order.paymentStatus === 'submitted' ? (
              <View style={styles.noticeCard}>
                <Text style={styles.noticeText}>{t.paymentAwaitingConfirmation}</Text>
              </View>
            ) : null}
            {order.paymentStatus === 'rejected' ? (
              <View style={styles.noticeCard}>
                <Text style={styles.noticeText}>{t.paymentRejectedMessage}</Text>
              </View>
            ) : null}
            <Text style={styles.contactText}>{`${t.paymentMode}: ${order.paymentMode}`}</Text>
            <Text style={styles.contactText}>{`${t.items}:`}</Text>
            {order.items.map(item => (
              <View key={`${order.id}_${item.id}`} style={styles.reviewCard}>
                <Text style={styles.adminItemTitle}>{`${item.name} x${item.qty}`}</Text>
                {item.variantSummary ? <Text style={styles.reviewMeta}>{item.variantSummary}</Text> : null}
                {item.isPrebook ? <Text style={styles.reviewMeta}>{t.preBookItem}</Text> : null}
                {order.status !== 'delivered' ? (
                  <View style={styles.noticeCard}>
                    <Text style={styles.noticeText}>{t.reviewAfterDelivery}</Text>
                  </View>
                ) : reviewProductId === item.id ? (
                  <>
                    <View style={styles.starRow}>
                      {[1, 2, 3, 4, 5].map(star => (
                        <TouchableOpacity
                          key={star}
                          style={[styles.starButton, reviewRating >= star && styles.starButtonActive]}
                          onPress={() => onChangeReviewRating(star)}>
                          <Text style={styles.starText}>★</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                    <TextInput
                      value={reviewComment}
                      onChangeText={onChangeReviewComment}
                      placeholder={t.reviewPlaceholder}
                      placeholderTextColor="#8D867D"
                      multiline
                      style={[styles.input, styles.textArea]}
                    />
                    <View style={styles.reviewPhotoRow}>
                      <TouchableOpacity style={styles.secondaryActionFull} onPress={onPickReviewPhoto}>
                        <Text style={styles.secondaryActionText}>{t.addPhoto}</Text>
                      </TouchableOpacity>
                      {reviewPhotoUri ? (
                        <TouchableOpacity style={styles.secondaryActionFull} onPress={onRemoveReviewPhoto}>
                          <Text style={styles.secondaryActionText}>{t.removePhoto}</Text>
                        </TouchableOpacity>
                      ) : null}
                    </View>
                    {reviewPhotoUri ? (
                      <View style={styles.reviewPhotoPreviewCard}>
                        <Image source={{uri: reviewPhotoUri}} style={styles.reviewPhotoPreview} />
                        <Text style={styles.reviewMeta}>{t.photoAttached}</Text>
                      </View>
                    ) : (
                      <Text style={styles.reviewMeta}>{t.photoUploadSoon}</Text>
                    )}
                    <TouchableOpacity style={styles.primaryAction} onPress={() => onSubmitReview(order, item)}>
                      <Text style={styles.primaryActionText}>{t.submitReview}</Text>
                    </TouchableOpacity>
                  </>
                ) : (
                  <TouchableOpacity style={styles.secondaryActionFull} onPress={() => onStartReview(item)}>
                    <Text style={styles.secondaryActionText}>{t.writeReview}</Text>
                  </TouchableOpacity>
                )}
              </View>
            ))}
            <Text style={styles.contactText}>{`${t.totalValue}: ${formatPrice(order.subtotal)}`}</Text>
            {order.couponDiscount > 0 ? (
              <Text style={styles.contactText}>{`${t.couponDiscount}: -${formatPrice(order.couponDiscount)}`}</Text>
            ) : null}
            <Text style={styles.contactText}>{`${t.finalTotal}: ${formatPrice(order.total)}`}</Text>
            <TouchableOpacity style={styles.primaryAction} onPress={() => onReorder(order)}>
              <Text style={styles.primaryActionText}>{t.reorder}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.secondaryActionFull} onPress={() => onSupport(order)}>
              <Text style={styles.secondaryActionText}>{t.supportOrder}</Text>
            </TouchableOpacity>
          </View>
        ))
      )}
    </ScrollView>
  );
}
