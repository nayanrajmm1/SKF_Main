import React from 'react';
import {ScrollView, Text, TouchableOpacity, View} from 'react-native';
import {formatPrice} from '../services/productService';
import {styles} from '../styles/appStyles';
import {OrderRecord} from '../types/app';

type OrderConfirmationScreenProps = {
  t: Record<string, string>;
  order: OrderRecord;
  onOpenOrders: () => void;
  onContinueShopping: () => void;
};

function getPaymentStatusLabel(t: Record<string, string>, order: OrderRecord) {
  if (order.paymentStatus === 'submitted') return t.paymentAwaitingConfirmation;
  if (order.paymentStatus === 'received') return t.paymentReceived;
  if (order.paymentStatus === 'rejected') return t.paymentRejected;
  return t.paymentPending;
}

export function OrderConfirmationScreen({t, order, onOpenOrders, onContinueShopping}: OrderConfirmationScreenProps) {
  return (
    <ScrollView style={styles.flexOne} contentContainerStyle={styles.screenContent} showsVerticalScrollIndicator={false}>
      <View style={styles.confirmationHeroCard}>
        <Text style={styles.confirmationEyebrow}>{t.orderConfirmedScreenTitle}</Text>
        <Text style={styles.confirmationTitle}>{t.orderPlaced}</Text>
        <Text style={styles.confirmationText}>{t.orderConfirmationMessage}</Text>
      </View>

      <View style={styles.formCard}>
        <Text style={styles.inputLabel}>{t.orderId}</Text>
        <Text style={styles.confirmationValue}>{order.id}</Text>

        <Text style={styles.inputLabel}>{t.paymentStatus}</Text>
        <View style={styles.noticeCard}>
          <Text style={styles.noticeText}>{getPaymentStatusLabel(t, order)}</Text>
        </View>

        <Text style={styles.inputLabel}>{t.status}</Text>
        <Text style={styles.contactText}>{order.status}</Text>

        <Text style={styles.inputLabel}>{t.paymentMode}</Text>
        <Text style={styles.contactText}>{order.paymentMode}</Text>

        {order.scheduledDateLabel && order.scheduledSlotLabel ? (
          <>
            <Text style={styles.inputLabel}>{t.scheduleFor}</Text>
            <Text style={styles.contactText}>{`${order.scheduledDateLabel} • ${order.scheduledSlotLabel}`}</Text>
          </>
        ) : null}

        <Text style={styles.inputLabel}>{t.finalTotal}</Text>
        <Text style={styles.confirmationValue}>{formatPrice(order.total)}</Text>

        <Text style={styles.inputLabel}>{t.items}</Text>
        {order.items.map(item => (
          <View key={`${order.id}_${item.cartKey}`} style={styles.reviewCard}>
            <Text style={styles.adminItemTitle}>{`${item.name} x${item.qty}`}</Text>
            {item.variantSummary ? <Text style={styles.reviewMeta}>{item.variantSummary}</Text> : null}
          </View>
        ))}

        <TouchableOpacity style={styles.primaryAction} onPress={onOpenOrders}>
          <Text style={styles.primaryActionText}>{t.openOrders}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.secondaryActionFull} onPress={onContinueShopping}>
          <Text style={styles.secondaryActionText}>{t.continueShopping}</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}
