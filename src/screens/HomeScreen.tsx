import React from 'react';
import {Animated, FlatList, Image, ScrollView, Text, TouchableOpacity, View} from 'react-native';
import {ProductCard} from '../components/ProductCard';
import {ShimmerBlock} from '../components/ShimmerBlock';
import {menuCategoryOrder} from '../constants/app';
import {buildImageSource, formatPrice, getCategoryIcon, getCategoryLabel} from '../services/productService';
import {styles} from '../styles/appStyles';
import {BannerItem, Coupon, HomeSectionKey, Language, OfferBroadcast, Product} from '../types/app';

type HomeScreenProps = {
  banners: BannerItem[];
  campaignOffers: OfferBroadcast[];
  featuredProducts: Product[];
  newLaunchProducts: Product[];
  bestSellerProducts: Product[];
  recentProducts: Product[];
  pickedForYouProducts: Product[];
  favoriteCategories: string[];
  recentSearches: string[];
  searchQuery: string;
  searchResults: Product[];
  customerName: string;
  greetingText: string;
  activeCoupons: Coupon[];
  loading: boolean;
  language: Language;
  t: Record<string, string>;
  onBannerPress: (banner: BannerItem) => void;
  onCampaignPress: (offer: OfferBroadcast) => void;
  onCategoryPress: (category: string) => void;
  onViewAll: (section: HomeSectionKey) => void;
  onOpenProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onBuyWhatsApp: (product: Product) => void;
  onApplyCoupon: (code: string) => void;
  isWishlistActive: (productId: string) => boolean;
  onToggleWishlist: (product: Product) => void;
};

export function HomeScreen({
  banners,
  campaignOffers,
  featuredProducts,
  newLaunchProducts,
  bestSellerProducts,
  recentProducts,
  pickedForYouProducts,
  favoriteCategories,
  searchQuery,
  searchResults,
  customerName,
  greetingText,
  activeCoupons,
  loading,
  language,
  t,
  onBannerPress,
  onCampaignPress,
  onCategoryPress,
  onViewAll,
  onOpenProduct,
  onAddToCart,
  onBuyWhatsApp,
  onApplyCoupon,
  isWishlistActive,
  onToggleWishlist,
}: HomeScreenProps) {
  const runWhenIdle = React.useCallback((task: () => void) => {
    const requestIdle = (globalThis as typeof globalThis & {
      requestIdleCallback?: (callback: () => void) => number;
      cancelIdleCallback?: (handle: number) => void;
    }).requestIdleCallback;
    const cancelIdle = (globalThis as typeof globalThis & {
      requestIdleCallback?: (callback: () => void) => number;
      cancelIdleCallback?: (handle: number) => void;
    }).cancelIdleCallback;

    if (typeof requestIdle === 'function') {
      const id = requestIdle(task);
      return () => {
        if (typeof cancelIdle === 'function') {
          cancelIdle(id);
          return;
        }
        clearTimeout(id);
      };
    }

    const timeoutId = setTimeout(task, 0);
    return () => clearTimeout(timeoutId);
  }, []);

  const [recentImageErrors, setRecentImageErrors] = React.useState<Record<string, boolean>>({});
  const [showExtendedContent, setShowExtendedContent] = React.useState(false);
  const [showBelowFoldContent, setShowBelowFoldContent] = React.useState(false);
  const [showAllSearchResults, setShowAllSearchResults] = React.useState(false);
  const safeBanners = React.useMemo(() => (Array.isArray(banners) ? banners : []), [banners]);
  const safeCampaignOffers = Array.isArray(campaignOffers) ? campaignOffers : [];
  const safeFeaturedProducts = Array.isArray(featuredProducts) ? featuredProducts : [];
  const safeNewLaunchProducts = Array.isArray(newLaunchProducts) ? newLaunchProducts : [];
  const safeBestSellerProducts = Array.isArray(bestSellerProducts) ? bestSellerProducts : [];
  const safeRecentProducts = Array.isArray(recentProducts) ? recentProducts : [];
  const safePickedForYouProducts = Array.isArray(pickedForYouProducts) ? pickedForYouProducts : [];
  const safeFavoriteCategories = Array.isArray(favoriteCategories) ? favoriteCategories : [];
  const safeSearchResults = Array.isArray(searchResults) ? searchResults : [];
  const bannerRef = React.useRef<FlatList<BannerItem> | null>(null);
  const bannerIndexRef = React.useRef(0);
  const bannerCardWidth =
    typeof styles.bannerCard.width === 'number' ? styles.bannerCard.width : 300;
  const scrollRef = React.useRef<ScrollView | null>(null);
  const introTop = React.useRef(new Animated.Value(18)).current;
  const introMid = React.useRef(new Animated.Value(18)).current;
  const introBottom = React.useRef(new Animated.Value(18)).current;
  const introTopOpacity = React.useRef(new Animated.Value(0)).current;
  const introMidOpacity = React.useRef(new Animated.Value(0)).current;
  const introBottomOpacity = React.useRef(new Animated.Value(0)).current;
  const [categoryBlockY, setCategoryBlockY] = React.useState(0);
  const topCategories = React.useMemo(() => menuCategoryOrder.slice(0, 6), []);

  React.useEffect(() => {
    bannerIndexRef.current = 0;
    if (!safeBanners.length) return;
    const timer = setInterval(() => {
      const next = (bannerIndexRef.current + 1) % safeBanners.length;
      bannerIndexRef.current = next;
      bannerRef.current?.scrollToIndex({index: next, animated: true});
    }, 3500);
    return () => clearInterval(timer);
  }, [safeBanners]);

  React.useEffect(() => {
    introTop.setValue(18);
    introMid.setValue(18);
    introBottom.setValue(18);
    introTopOpacity.setValue(0);
    introMidOpacity.setValue(0);
    introBottomOpacity.setValue(0);

    Animated.stagger(90, [
      Animated.parallel([
        Animated.timing(introTop, {toValue: 0, duration: 260, useNativeDriver: true}),
        Animated.timing(introTopOpacity, {toValue: 1, duration: 240, useNativeDriver: true}),
      ]),
      Animated.parallel([
        Animated.timing(introMid, {toValue: 0, duration: 280, useNativeDriver: true}),
        Animated.timing(introMidOpacity, {toValue: 1, duration: 260, useNativeDriver: true}),
      ]),
      Animated.parallel([
        Animated.timing(introBottom, {toValue: 0, duration: 300, useNativeDriver: true}),
        Animated.timing(introBottomOpacity, {toValue: 1, duration: 280, useNativeDriver: true}),
      ]),
    ]).start();
  }, [
    introBottom,
    introBottomOpacity,
    introMid,
    introMidOpacity,
    introTop,
    introTopOpacity,
    safeBanners.length,
    safeFeaturedProducts.length,
  ]);

  React.useEffect(() => {
    setShowExtendedContent(false);
    setShowBelowFoldContent(false);
    const cancelIdleTask = runWhenIdle(() => {
      setShowExtendedContent(true);
      setTimeout(() => setShowBelowFoldContent(true), 180);
    });
    return cancelIdleTask;
  }, [loading, runWhenIdle, safeFeaturedProducts.length, safeBanners.length]);

  React.useEffect(() => {
    setShowAllSearchResults(false);
  }, [searchQuery]);

  const renderHorizontalSection = (
    title: string,
    list: Product[],
    sectionKey: HomeSectionKey,
    options?: {showAddButton?: boolean},
  ) => {
    if (!list.length) return null;

    return (
      <View style={styles.sectionWrap}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>{title}</Text>
          <TouchableOpacity onPress={() => onViewAll(sectionKey)}>
            <Text style={styles.viewAllText}>{t.viewAll}</Text>
          </TouchableOpacity>
        </View>

        <FlatList
          data={list}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.horizontalListContent}
          initialNumToRender={4}
          maxToRenderPerBatch={4}
          windowSize={3}
          removeClippedSubviews={false}
          renderItem={({item}) => (
            <ProductCard
              item={item}
              onPress={() => onOpenProduct(item)}
              onAddToCart={() => onAddToCart(item)}
              onBuyWhatsApp={() => onBuyWhatsApp(item)}
              showAddButton={options?.showAddButton ?? true}
              compact
              wishlistActive={isWishlistActive(item.id)}
              onToggleWishlist={() => onToggleWishlist(item)}
            />
          )}
        />
      </View>
    );
  };

  if (searchQuery.trim()) {
    const visibleSearchResults = showAllSearchResults ? safeSearchResults : safeSearchResults.slice(0, 4);
    return (
      <ScrollView
        ref={scrollRef}
        style={styles.flexOne}
        contentContainerStyle={styles.screenContent}
        showsVerticalScrollIndicator={false}>
        <View style={styles.sectionWrap}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>{`Search Results`}</Text>
            {safeSearchResults.length > 4 ? (
              <TouchableOpacity onPress={() => setShowAllSearchResults(prev => !prev)}>
                <Text style={styles.viewAllText}>{showAllSearchResults ? 'Show Less' : t.viewAll}</Text>
              </TouchableOpacity>
            ) : (
              <Text style={styles.searchResultsMeta}>{`${safeSearchResults.length} items`}</Text>
            )}
          </View>
          {safeSearchResults.length ? (
            <FlatList
              data={visibleSearchResults}
              numColumns={2}
              scrollEnabled={false}
              keyExtractor={item => item.id}
              columnWrapperStyle={styles.searchResultsGridRow}
              contentContainerStyle={styles.searchResultsGrid}
              initialNumToRender={4}
              maxToRenderPerBatch={6}
              windowSize={4}
              renderItem={({item}) => (
                <View style={styles.searchResultCardWrap}>
                  <ProductCard
                    item={item}
                    onPress={() => onOpenProduct(item)}
                    onAddToCart={() => onAddToCart(item)}
                    onBuyWhatsApp={() => onBuyWhatsApp(item)}
                    showAddButton
                    fillWidth
                    wishlistActive={isWishlistActive(item.id)}
                    onToggleWishlist={() => onToggleWishlist(item)}
                  />
                </View>
              )}
            />
          ) : (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>No products found</Text>
            </View>
          )}
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView
      ref={scrollRef}
      style={styles.flexOne}
      contentContainerStyle={styles.screenContent}
      stickyHeaderIndices={[safeBanners.length ? 2 : 1]}
      showsVerticalScrollIndicator={false}>
      <Animated.View
        style={[
          styles.homeGreetingWrap,
          {opacity: introTopOpacity, transform: [{translateY: introTop}]},
        ]}>
        <Text style={styles.homeGreetingEyebrow}>{greetingText}</Text>
        <Text style={styles.homeGreetingTitle}>{customerName ? `${customerName}, ${t.welcomeBack}` : t.appName}</Text>
      </Animated.View>

      {safeBanners.length ? (
        <Animated.View style={{opacity: introMidOpacity, transform: [{translateY: introMid}]}}>
          <FlatList
          ref={bannerRef}
          data={safeBanners}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          keyExtractor={item => item.id}
          initialNumToRender={1}
          maxToRenderPerBatch={2}
          windowSize={3}
          removeClippedSubviews
          getItemLayout={(_, index) => ({
            length: bannerCardWidth,
            offset: bannerCardWidth * index,
            index,
          })}
          onMomentumScrollEnd={event => {
            const nextIndex = Math.round(event.nativeEvent.contentOffset.x / Math.max(bannerCardWidth, 1));
            bannerIndexRef.current = nextIndex % safeBanners.length;
          }}
          renderItem={({item}) => (
            <TouchableOpacity style={styles.bannerCard} activeOpacity={0.92} onPress={() => onBannerPress(item)}>
              <Image source={buildImageSource(item.image, 'thumb')} style={styles.bannerImage} resizeMode="cover" fadeDuration={0} />
              <View style={styles.bannerOverlay}>
                <Text style={styles.bannerTitle}>{item.title}</Text>
                <Text style={styles.bannerSubtitle}>{item.subtitle}</Text>
              </View>
            </TouchableOpacity>
          )}
          />
        </Animated.View>
      ) : null}

      <Animated.View
        style={[
          styles.homeStickyChipsWrap,
          {opacity: introMidOpacity, transform: [{translateY: introMid}]},
        ]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.homeStickyChipsContent}>
          <TouchableOpacity style={styles.homeSectionChip} onPress={() => onViewAll('featured')}>
            <Text style={styles.homeSectionChipText}>{t.featuredShort}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.homeSectionChip} onPress={() => onViewAll('newLaunch')}>
            <Text style={styles.homeSectionChipText}>{t.newShort}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.homeSectionChip} onPress={() => onViewAll('bestSeller')}>
            <Text style={styles.homeSectionChipText}>{t.bestSellerShort}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.homeSectionChip}
            onPress={() => scrollRef.current?.scrollTo({y: categoryBlockY, animated: true})}>
            <Text style={styles.homeSectionChipText}>{t.categories}</Text>
          </TouchableOpacity>
        </ScrollView>
      </Animated.View>

      {activeCoupons.length ? (
        <Animated.View
          style={[
            styles.homeOfferStrip,
            {opacity: introMidOpacity, transform: [{translateY: introMid}]},
          ]}>
          <View style={styles.homeOfferStripHead}>
            <Text style={styles.homeOfferStripText}>{activeCoupons[0].code}</Text>
            <Text style={styles.homeOfferStripMeta}>{activeCoupons[0].description}</Text>
          </View>
          <View style={styles.homeOfferStripActions}>
            <TouchableOpacity style={styles.homeOfferActionButton} onPress={() => onApplyCoupon(activeCoupons[0].code)}>
              <Text style={styles.homeOfferActionText}>{t.applyCoupon}</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      ) : null}

      {loading && !safeFeaturedProducts.length ? (
        <View style={styles.sectionWrap}>
          <ShimmerBlock style={styles.bannerSkeleton} />
          <View style={styles.skeletonRow}>
            <ShimmerBlock style={styles.productSkeletonCard} />
            <ShimmerBlock style={styles.productSkeletonCard} />
          </View>
        </View>
      ) : null}

      <Animated.View style={{opacity: introBottomOpacity, transform: [{translateY: introBottom}]}}>
        {showExtendedContent && safeCampaignOffers.length ? (
          <View style={styles.sectionWrap}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>{t.festiveCampaigns}</Text>
            </View>
            <FlatList
              data={safeCampaignOffers}
              horizontal
              showsHorizontalScrollIndicator={false}
              keyExtractor={item => item.id}
              contentContainerStyle={styles.horizontalListContent}
              renderItem={({item}) => (
                <TouchableOpacity
                  style={styles.campaignCard}
                  onPress={() => onCampaignPress(item)}
                  activeOpacity={0.9}>
                  <Text style={styles.campaignEyebrow}>{item.targetValue || t.offers}</Text>
                  <Text style={styles.campaignTitle}>{item.title}</Text>
                  <Text style={styles.campaignSubtitle}>{item.body}</Text>
                  <View style={styles.campaignCtaWrap}>
                    <Text style={styles.campaignCta}>{t.viewAll}</Text>
                  </View>
                </TouchableOpacity>
              )}
            />
          </View>
        ) : null}
        {renderHorizontalSection(t.featured, safeFeaturedProducts, 'featured')}
        {showExtendedContent ? renderHorizontalSection(t.newLaunch, safeNewLaunchProducts, 'newLaunch') : null}
        {showExtendedContent ? renderHorizontalSection(t.bestSeller, safeBestSellerProducts, 'bestSeller') : null}
        {showBelowFoldContent && safeRecentProducts.length ? (
          <View style={styles.sectionWrap}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>{t.recentProducts}</Text>
              <TouchableOpacity onPress={() => onViewAll('recent')}>
                <Text style={styles.viewAllText}>{t.viewAll}</Text>
              </TouchableOpacity>
            </View>
            <FlatList
              data={safeRecentProducts.slice(0, 8)}
              horizontal
              showsHorizontalScrollIndicator={false}
              keyExtractor={item => `recent_${item.id}`}
              contentContainerStyle={styles.horizontalListContent}
              renderItem={({item}) => (
                <TouchableOpacity style={styles.recentlyViewedCard} onPress={() => onOpenProduct(item)} activeOpacity={0.9}>
                  {item.images[0] && !recentImageErrors[item.id] ? (
                    <Image
                      source={buildImageSource(item.images[0], 'thumb')}
                      style={styles.recentlyViewedImage}
                      resizeMode="cover"
                      fadeDuration={0}
                      onError={() =>
                        setRecentImageErrors(prev => ({
                          ...prev,
                          [item.id]: true,
                        }))
                      }
                    />
                  ) : (
                    <View style={[styles.recentlyViewedImage, styles.productImageFallback]} />
                  )}
                  <View style={styles.recentlyViewedBody}>
                    <Text style={styles.recentlyViewedTitle} numberOfLines={2}>
                      {item.name}
                    </Text>
                    <Text style={styles.recentlyViewedMeta}>{item.category}</Text>
                    {item.category !== 'Mattresses' ? (
                      <Text style={styles.recentlyViewedPrice}>{formatPrice(item.sellingPrice)}</Text>
                    ) : null}
                  </View>
                </TouchableOpacity>
              )}
            />
          </View>
        ) : null}
        {showBelowFoldContent ? renderHorizontalSection(t.pickedForYou, safePickedForYouProducts, 'featured') : null}
      </Animated.View>

      {showBelowFoldContent && safeFavoriteCategories.length ? (
        <View style={styles.sectionWrap}>
          <Text style={styles.sectionTitle}>{t.favoriteCategories}</Text>
          <View style={styles.adminActionRow}>
            {safeFavoriteCategories.map(category => (
              <TouchableOpacity key={category} style={styles.adminActionButton} onPress={() => onCategoryPress(category)}>
                <Text style={styles.adminActionButtonText}>{getCategoryLabel(category, language)}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      ) : null}

      {showExtendedContent ? (
        <View
          style={styles.sectionWrap}
          onLayout={event => setCategoryBlockY(event.nativeEvent.layout.y)}>
          <Text style={styles.sectionTitle}>{t.popularCategories}</Text>

          <View style={styles.categoryGrid}>
            {topCategories.map(category => (
              <TouchableOpacity
                key={category}
                style={styles.categoryTile}
                onPress={() => onCategoryPress(category)}>
                <Text style={styles.categoryTileIcon}>{getCategoryIcon(category)}</Text>
                <View style={styles.categoryTileLabelWrap}>
                  <Text style={styles.categoryTileText}>{getCategoryLabel(category, language)}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      ) : null}

      {showBelowFoldContent ? (
        <>
          <View style={styles.credibilityCard}>
            <Text style={styles.sectionTitle}>{t.whyChooseUs}</Text>
            <Text style={styles.noticeText}>{t.storeTrustAddress}</Text>
            <Text style={styles.noticeText}>{t.storeTrustAuthorized}</Text>
            <Text style={styles.noticeText}>{t.storeTrustWhatsapp}</Text>
            <Text style={styles.noticeText}>{t.storeTrustPickup}</Text>
            <Text style={styles.noticeText}>{t.storeTrustEta}</Text>
          </View>

          <View style={styles.sectionWrap}>
            <Text style={styles.sectionTitle}>{t.whyBuyTitle}</Text>
            <View style={styles.whyBuyGrid}>
              {[t.whyBuyOne, t.whyBuyTwo, t.whyBuyThree, t.whyBuyFour].map(point => (
                <View key={point} style={styles.whyBuyTile}>
                  <Text style={styles.whyBuyTileText}>{point}</Text>
                </View>
              ))}
            </View>
          </View>
        </>
      ) : null}
    </ScrollView>
  );
}
