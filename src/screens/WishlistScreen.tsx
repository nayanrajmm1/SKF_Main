import React from 'react';
import {FlatList, Text, TouchableOpacity, View} from 'react-native';
import {ProductCard} from '../components/ProductCard';
import {styles} from '../styles/appStyles';
import {Product} from '../types/app';

type WishlistScreenProps = {
  items: Product[];
  emptyText: string;
  removeLabel: string;
  shareLabel: string;
  onOpenProduct: (product: Product) => void;
  onRemove: (productId: string) => void;
  onAddToCart: (product: Product) => void;
  onToggleWishlist: (product: Product) => void;
  onShareWishlist: () => void;
};

export function WishlistScreen({
  items,
  emptyText,
  removeLabel,
  shareLabel,
  onOpenProduct,
  onRemove,
  onAddToCart,
  onToggleWishlist,
  onShareWishlist,
}: WishlistScreenProps) {
  const data = Array.isArray(items) ? items : [];

  return (
    <FlatList
      style={styles.flexOne}
      contentContainerStyle={styles.screenContent}
      showsVerticalScrollIndicator={false}
      data={data}
      numColumns={2}
      keyExtractor={item => item.id}
      initialNumToRender={8}
      maxToRenderPerBatch={8}
      windowSize={7}
      removeClippedSubviews
      ListHeaderComponent={
        <View style={styles.wishlistHeaderRow}>
          <Text style={styles.sectionTitle}>Wishlist</Text>
          {data.length ? (
            <TouchableOpacity style={styles.secondaryActionCompact} onPress={onShareWishlist}>
              <Text style={styles.secondaryActionText}>{shareLabel}</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      }
      ListEmptyComponent={
        <View style={styles.emptyBox}>
          <Text style={styles.emptyStateIcon}>♡</Text>
          <Text style={styles.emptyText}>{emptyText}</Text>
          <Text style={styles.emptyStateHint}>{'Save items you like and come back to them anytime.'}</Text>
        </View>
      }
      columnWrapperStyle={styles.wishlistGridRow}
      renderItem={({item}) => (
        <View style={styles.wishlistCardWrap}>
          <ProductCard
            item={item}
            onPress={() => onOpenProduct(item)}
            onAddToCart={() => onAddToCart(item)}
            fillWidth
            wishlistActive
            onToggleWishlist={() => onToggleWishlist(item)}
          />
          <TouchableOpacity style={styles.secondaryActionFull} onPress={() => onRemove(item.id)}>
            <Text style={styles.secondaryActionText}>{removeLabel}</Text>
          </TouchableOpacity>
        </View>
      )}
    />
  );
}
