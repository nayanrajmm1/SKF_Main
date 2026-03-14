import React from 'react';
import {Animated, Image, PanResponder, ScrollView, Text, TouchableOpacity, View} from 'react-native';
import {buildImageSource, formatPrice} from '../services/productService';
import {styles} from '../styles/appStyles';
import {CartItem, SavedCartRecord} from '../types/app';

function SwipeCartCard({
  item,
  t,
  onChangeQty,
  onRemove,
}: {
  item: CartItem;
  t: Record<string, string>;
  onChangeQty: (cartKey: string, delta: number) => void;
  onRemove: (cartKey: string) => void;
}) {
  const translateX = React.useRef(new Animated.Value(0)).current;
  const removeTriggered = React.useRef(false);

  const panResponder = React.useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gestureState) =>
          Math.abs(gestureState.dx) > 12 && Math.abs(gestureState.dx) > Math.abs(gestureState.dy),
        onPanResponderMove: (_, gestureState) => {
          const next = Math.min(0, gestureState.dx);
          translateX.setValue(next);
        },
        onPanResponderRelease: (_, gestureState) => {
          if (gestureState.dx < -88 && !removeTriggered.current) {
            removeTriggered.current = true;
            Animated.timing(translateX, {
              toValue: -320,
              duration: 180,
              useNativeDriver: true,
            }).start(() => onRemove(item.cartKey));
            return;
          }
          Animated.spring(translateX, {
            toValue: 0,
            useNativeDriver: true,
            bounciness: 8,
          }).start();
        },
      }),
    [item.cartKey, onRemove, translateX],
  );

  return (
    <View style={styles.cartSwipeWrap}>
      <View style={styles.cartSwipeAction}>
        <Text style={styles.cartSwipeActionText}>{t.removeItem}</Text>
      </View>
      <Animated.View style={[styles.cartCard, {transform: [{translateX}]}]} {...panResponder.panHandlers}>
        <Image source={buildImageSource(item.images[0], 'thumb')} style={styles.cartImage} resizeMode="cover" />
        <View style={styles.cartInfo}>
          <Text style={styles.cartName} numberOfLines={2}>
            {item.name}
          </Text>
          {item.variantSummary ? <Text style={styles.cartMeta}>{item.variantSummary}</Text> : null}
          <Text style={styles.cartPrice}>{formatPrice(item.sellingPrice)}</Text>
          {item.isPrebook ? <Text style={styles.cartMeta}>{t.preBookItem}</Text> : null}
          <View style={styles.cartFooterRow}>
            <View style={styles.qtyRow}>
              <TouchableOpacity style={styles.qtyButton} onPress={() => onChangeQty(item.cartKey, -1)}>
                <Text style={styles.qtyButtonText}>-</Text>
              </TouchableOpacity>
              <Text style={styles.qtyValue}>{item.qty}</Text>
              <TouchableOpacity style={styles.qtyButton} onPress={() => onChangeQty(item.cartKey, 1)}>
                <Text style={styles.qtyButtonText}>+</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity style={styles.cartRemoveButton} onPress={() => onRemove(item.cartKey)}>
              <Text style={styles.cartRemoveButtonText}>{t.removeItem}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Animated.View>
    </View>
  );
}

type CartScreenProps = {
  t: Record<string, string>;
  cart: CartItem[];
  savedCarts: SavedCartRecord[];
  totalLabel: string;
  totalValue: number;
  emptyText: string;
  proceedLabel: string;
  onChangeQty: (cartKey: string, delta: number) => void;
  onRemove: (cartKey: string) => void;
  onProceed: () => void;
  onSaveCartForLater: () => void;
  onRestoreSavedCart: (savedCart: SavedCartRecord) => void;
  onDeleteSavedCart: (savedCartId: string) => void;
};

export function CartScreen({
  t,
  cart,
  savedCarts,
  totalLabel,
  totalValue,
  emptyText,
  proceedLabel,
  onChangeQty,
  onRemove,
  onProceed,
  onSaveCartForLater,
  onRestoreSavedCart,
  onDeleteSavedCart,
}: CartScreenProps) {
  return (
    <ScrollView
      style={styles.flexOne}
      contentContainerStyle={styles.screenContent}
      showsVerticalScrollIndicator={false}>
      <Text style={styles.sectionTitle}>Cart</Text>

      {!cart.length ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyStateIcon}>🛒</Text>
          <Text style={styles.emptyText}>{emptyText}</Text>
          <Text style={styles.emptyStateHint}>{t.browseProductsHint}</Text>
        </View>
      ) : (
        <>
          {cart.map(item => (
            <SwipeCartCard
              key={item.cartKey}
              item={item}
              t={t}
              onChangeQty={onChangeQty}
              onRemove={onRemove}
            />
          ))}

          <View style={styles.totalCard}>
            <Text style={styles.totalLabel}>{totalLabel}</Text>
            <Text style={styles.totalValue}>{formatPrice(totalValue)}</Text>
          </View>

          <TouchableOpacity style={styles.secondaryActionFull} onPress={onSaveCartForLater}>
            <Text style={styles.secondaryActionText}>{t.saveCartForLater}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.primaryAction} onPress={onProceed}>
            <Text style={styles.primaryActionText}>{proceedLabel}</Text>
          </TouchableOpacity>
        </>
      )}

      {savedCarts.length ? (
        <View style={styles.formCard}>
          <Text style={styles.sectionTitle}>{t.savedCarts}</Text>
          {savedCarts.map(item => (
            <View key={item.id} style={styles.savedAddressChip}>
              <TouchableOpacity style={styles.savedAddressSelectArea} onPress={() => onRestoreSavedCart(item)}>
                <Text style={styles.savedAddressChipTitle}>{item.title}</Text>
                <Text style={styles.savedAddressChipMeta}>{new Date(item.createdAtMs).toLocaleString()}</Text>
                <Text style={styles.savedAddressChipText}>{`${item.items.length} ${t.items}`}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.savedAddressDeleteButton} onPress={() => onDeleteSavedCart(item.id)}>
                <Text style={styles.savedAddressDeleteText}>×</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      ) : null}
    </ScrollView>
  );
}
