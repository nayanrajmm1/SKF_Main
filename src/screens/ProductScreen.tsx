import React from 'react';
import {Animated, FlatList, Image, Modal, Platform, Pressable, ScrollView, Text, TextInput, TouchableOpacity, View, useWindowDimensions} from 'react-native';
import {ProductCard} from '../components/ProductCard';
import {ShimmerBlock} from '../components/ShimmerBlock';
import {buildImageSource, formatPrice, getFallbackImageSource} from '../services/productService';
import {styles} from '../styles/appStyles';
import {Language, Product, ProductQuestion, ReviewRecord, VariantGroup} from '../types/app';

const MATTRESS_DETAIL_TABS = ['Specifications', 'Product Policies'] as const;

type ProductScreenProps = {
  product: Product;
  relatedProducts: Product[];
  productQuestions: ProductQuestion[];
  questionSubmitting: boolean;
  t: Record<string, string>;
  language: Language;
  productImageIndex: number;
  averageRating: number;
  reviews: ReviewRecord[];
  selectedVariantChoices: Record<string, string>;
  selectedVariantSummary: string;
  selectedVariantGroups: VariantGroup[];
  onShareProduct: (product: Product) => void;
  onSetProductImageIndex: (value: number) => void;
  onAddToCart: (product: Product) => void;
  onBuyNow: (product: Product) => void;
  onNeedHelp: () => void;
  onOpenProduct: (product: Product) => void;
  onToggleWishlist: (product: Product) => void;
  onSelectVariant: (groupName: string, optionLabel: string) => void;
  onSubmitQuestion: (question: string) => void;
};

function getTouchDistance(touches: ReadonlyArray<{pageX: number; pageY: number}>) {
  if (touches.length < 2) return 0;
  const [first, second] = touches;
  const dx = first.pageX - second.pageX;
  const dy = first.pageY - second.pageY;
  return Math.sqrt(dx * dx + dy * dy);
}

function ZoomableGalleryImage({
  item,
  index,
  source,
  onError,
  onZoomStateChange,
}: {
  item: string;
  index: number;
  source: {uri: string};
  onError: (uri: string, index: number) => void;
  onZoomStateChange?: (zoomed: boolean) => void;
}) {
  const scale = React.useRef(new Animated.Value(1)).current;
  const translateX = React.useRef(new Animated.Value(0)).current;
  const translateY = React.useRef(new Animated.Value(0)).current;
  const baseScaleRef = React.useRef(1);
  const startDistanceRef = React.useRef(0);
  const panOffsetRef = React.useRef({x: 0, y: 0});
  const panStartRef = React.useRef({x: 0, y: 0});

  const handleTouchStart = React.useCallback(
    (event: {nativeEvent: {touches: ReadonlyArray<{pageX: number; pageY: number}>}}) => {
      const touches = event.nativeEvent.touches;
      if (touches.length >= 2) {
        startDistanceRef.current = getTouchDistance(touches);
        onZoomStateChange?.(true);
      } else if (touches.length === 1 && baseScaleRef.current > 1.02) {
        panStartRef.current = {
          x: touches[0].pageX - panOffsetRef.current.x,
          y: touches[0].pageY - panOffsetRef.current.y,
        };
      }
    },
    [onZoomStateChange],
  );

  const handleTouchMove = React.useCallback(
    (event: {nativeEvent: {touches: ReadonlyArray<{pageX: number; pageY: number}>}}) => {
      const touches = event.nativeEvent.touches;
      if (touches.length >= 2) {
        const distance = getTouchDistance(touches);
        if (!startDistanceRef.current) {
          startDistanceRef.current = distance;
          return;
        }
        const nextScale = baseScaleRef.current * (distance / startDistanceRef.current);
        const clampedScale = Math.max(1, Math.min(nextScale, 3));
        scale.setValue(clampedScale);
        onZoomStateChange?.(clampedScale > 1.02);
        return;
      }
      if (touches.length === 1 && baseScaleRef.current > 1.02) {
        const nextX = touches[0].pageX - panStartRef.current.x;
        const nextY = touches[0].pageY - panStartRef.current.y;
        panOffsetRef.current = {x: nextX, y: nextY};
        translateX.setValue(nextX);
        translateY.setValue(nextY);
      }
    },
    [onZoomStateChange, scale, translateX, translateY],
  );

  const handleTouchEnd = React.useCallback(() => {
    scale.stopAnimation(value => {
      const clamped = Math.max(1, Math.min(value, 3));
      baseScaleRef.current = clamped;
      startDistanceRef.current = 0;
      if (clamped <= 1.02) {
        baseScaleRef.current = 1;
        onZoomStateChange?.(false);
        Animated.spring(scale, {
          toValue: 1,
          useNativeDriver: true,
          bounciness: 0,
        }).start();
        Animated.parallel([
          Animated.spring(translateX, {
            toValue: 0,
            useNativeDriver: true,
            bounciness: 0,
          }),
          Animated.spring(translateY, {
            toValue: 0,
            useNativeDriver: true,
            bounciness: 0,
          }),
        ]).start();
        panOffsetRef.current = {x: 0, y: 0};
      } else {
        onZoomStateChange?.(true);
      }
    });
  }, [onZoomStateChange, scale, translateX, translateY]);

  React.useEffect(() => {
    baseScaleRef.current = 1;
    startDistanceRef.current = 0;
    panOffsetRef.current = {x: 0, y: 0};
    panStartRef.current = {x: 0, y: 0};
    scale.setValue(1);
    translateX.setValue(0);
    translateY.setValue(0);
    onZoomStateChange?.(false);
  }, [item, onZoomStateChange, scale, translateX, translateY]);

  if (Platform.OS === 'ios') {
    return (
      <ScrollView
        style={styles.fullscreenZoomWrap}
        contentContainerStyle={styles.fullscreenZoomContent}
        maximumZoomScale={3}
        minimumZoomScale={1}
        centerContent
        bouncesZoom={false}
        showsHorizontalScrollIndicator={false}
        showsVerticalScrollIndicator={false}>
        <Image
          source={source}
          style={styles.fullscreenGalleryImage}
          resizeMode="contain"
          fadeDuration={0}
          onError={() => onError(item, index)}
        />
      </ScrollView>
    );
  }

  return (
    <View
      style={styles.fullscreenZoomWrap}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}>
      <Animated.View
        style={[
          styles.fullscreenZoomContent,
          {transform: [{translateX}, {translateY}, {scale}]},
        ]}>
        <Image
          source={source}
          style={styles.fullscreenGalleryImage}
          resizeMode="contain"
          fadeDuration={0}
          onError={() => onError(item, index)}
        />
      </Animated.View>
    </View>
  );
}

export function ProductScreen({
  product,
  relatedProducts,
  productQuestions,
  questionSubmitting,
  t,
  language,
  productImageIndex,
  averageRating,
  reviews,
  selectedVariantChoices,
  selectedVariantSummary,
  selectedVariantGroups,
  onShareProduct,
  onSetProductImageIndex,
  onAddToCart,
  onBuyNow,
  onNeedHelp,
  onOpenProduct,
  onToggleWishlist,
  onSelectVariant,
  onSubmitQuestion,
}: ProductScreenProps) {
  const {width: windowWidth} = useWindowDimensions();
  const heroWidth = windowWidth - 32;
  const isMattress = product.category === 'Mattresses';
  const productDescriptionText = language === 'hi' && product.descriptionHi ? product.descriptionHi : product.description;
  const [galleryOpen, setGalleryOpen] = React.useState(false);
  const [failedImages, setFailedImages] = React.useState<Record<string, boolean>>({});
  const [loadedImages, setLoadedImages] = React.useState<Record<string, boolean>>({});
  const [imageModeOverrides, setImageModeOverrides] = React.useState<Record<string, 'full'>>({});
  const [fullscreenZoomed, setFullscreenZoomed] = React.useState(false);
  const [fullscreenImageIndex, setFullscreenImageIndex] = React.useState(0);
  const [mattressDetailTab, setMattressDetailTab] = React.useState<(typeof MATTRESS_DETAIL_TABS)[number]>('Specifications');
  const [questionInput, setQuestionInput] = React.useState('');
  const scrollRef = React.useRef<ScrollView | null>(null);
  const heroListRef = React.useRef<FlatList<string> | null>(null);
  const detailPairs = [
    {label: t.dimensions, value: product.dimensions, icon: '▣'},
    {label: t.material, value: product.material, icon: '◫'},
    {label: t.color, value: product.color, icon: '◉'},
    {label: t.warranty, value: product.warranty, icon: '✓'},
    {label: t.brand, value: product.brand, icon: '◆'},
    {label: t.roomType, value: product.roomType, icon: '⌂'},
  ].filter(item => item.value);

  React.useEffect(() => {
    setFailedImages({});
    setLoadedImages({});
    setImageModeOverrides({});
    product.images.forEach(uri => {
      const thumbSource = buildImageSource(uri, 'thumb');
      if (thumbSource.uri) {
        Image.prefetch(thumbSource.uri).catch(() => {});
      }
    });
  }, [product.id, product.images]);

  React.useEffect(() => {
    scrollRef.current?.scrollTo({y: 0, animated: false});
  }, [product.id]);

  React.useEffect(() => {
    if (!galleryOpen) {
      setFullscreenZoomed(false);
    }
  }, [galleryOpen]);

  React.useEffect(() => {
    if (galleryOpen) {
      setFullscreenImageIndex(productImageIndex);
    }
  }, [galleryOpen, productImageIndex]);

  const activeImageIndex =
    product.images[productImageIndex] !== undefined ? productImageIndex : 0;
  const activeImageUri = product.images[activeImageIndex] || '';

  React.useEffect(() => {
    heroListRef.current?.scrollToIndex({index: activeImageIndex, animated: true, viewPosition: 0});
  }, [activeImageIndex, product.id]);

  React.useEffect(() => {
    setFullscreenZoomed(false);
  }, [product.id, productImageIndex]);

  React.useEffect(() => {
    setMattressDetailTab('Specifications');
  }, [product.id]);

  React.useEffect(() => {
    setQuestionInput('');
  }, [product.id]);

  const findNextWorkingIndex = React.useCallback(
    (startIndex: number) => {
      if (!product.images.length) return 0;
      for (let offset = 1; offset <= product.images.length; offset += 1) {
        const nextIndex = (startIndex + offset) % product.images.length;
        const uri = product.images[nextIndex];
        const key = `${product.id}_${nextIndex}_${uri}`;
        if (!failedImages[key]) {
          return nextIndex;
        }
      }
      return startIndex;
    },
    [failedImages, product.id, product.images],
  );

  const getImageSource = React.useCallback(
    (uri: string, index: number, mode: 'full' | 'thumb' = 'full') => {
      const key = `${product.id}_${index}_${uri}`;
      if (failedImages[key]) {
        return getFallbackImageSource();
      }
      const preferredMode = mode === 'thumb' ? imageModeOverrides[key] || 'thumb' : mode;
      return buildImageSource(uri, preferredMode);
    },
    [failedImages, imageModeOverrides, product.id],
  );

  const handleImageLoad = React.useCallback(
    (uri: string, index: number) => {
      const key = `${product.id}_${index}_${uri}`;
      setLoadedImages(prev => (prev[key] ? prev : {...prev, [key]: true}));
    },
    [product.id],
  );

  const handleImageError = React.useCallback(
    (uri: string, index: number, mode: 'full' | 'thumb' = 'full') => {
      const key = `${product.id}_${index}_${uri}`;
      if (mode === 'thumb') {
        setImageModeOverrides(prev => (prev[key] === 'full' ? prev : {...prev, [key]: 'full'}));
        setLoadedImages(prev => {
          if (!(key in prev)) return prev;
          const next = {...prev};
          delete next[key];
          return next;
        });
        return;
      }
      setFailedImages(prev => ({...prev, [key]: true}));
      setLoadedImages(prev => ({...prev, [key]: true}));
      if (index === productImageIndex && product.images.length > 1) {
        const nextIndex = findNextWorkingIndex(index);
        if (nextIndex !== index) {
          onSetProductImageIndex(nextIndex);
        }
      }
    },
    [findNextWorkingIndex, onSetProductImageIndex, product.id, product.images.length, productImageIndex],
  );

  const fullscreenActiveIndex =
    product.images[fullscreenImageIndex] !== undefined ? fullscreenImageIndex : activeImageIndex;

  const mattressSpecifications = product.mattressSpecifications || [];

  const mattressPolicies = product.mattressPolicies || [];
  const trustBadges = [
    {id: 'genuine', label: t.trustGenuine},
    {id: 'authorized', label: t.trustAuthorized},
    product.warranty ? {id: 'warranty', label: t.trustWarranty} : null,
    {id: 'support', label: t.trustSupport},
  ].filter(Boolean) as Array<{id: string; label: string}>;

  const getVariantOptionMeta = React.useCallback(
    (groupName: string, optionLabel: string) => {
      if (product.category !== 'Mattresses' || !product.mattressPriceMatrix) {
        return undefined;
      }

      const selectedDimension = String(
        groupName === 'Dimension' ? optionLabel : selectedVariantChoices.Dimension || '',
      )
        .toLowerCase()
        .replace(/\s*inch\b/g, '')
        .replace(/\s+/g, '')
        .trim();
      const selectedThickness = String(
        groupName === 'Thickness' ? optionLabel : selectedVariantChoices.Thickness || '',
      )
        .toLowerCase()
        .replace(/\s*inch\b/g, '')
        .replace(/\s+/g, '')
        .trim();

      if (!selectedDimension || !selectedThickness) return undefined;

      const priceEntry = product.mattressPriceMatrix[`${selectedDimension}_${selectedThickness}`];
      if (!priceEntry) return undefined;

      return formatPrice(priceEntry.price ?? priceEntry.mrp ?? product.sellingPrice);
    },
    [product.category, product.mattressPriceMatrix, product.sellingPrice, selectedVariantChoices.Dimension, selectedVariantChoices.Thickness],
  );

  return (
    <View style={styles.flexOne}>
      <ScrollView
        ref={scrollRef}
        style={styles.flexOne}
        contentContainerStyle={styles.productScreenContent}
        showsVerticalScrollIndicator={false}>
        <View style={[styles.productHero, {width: heroWidth}]}>
          <FlatList
            ref={heroListRef}
            data={product.images}
            horizontal
            pagingEnabled
            nestedScrollEnabled
            showsHorizontalScrollIndicator={false}
            keyExtractor={(item, index) => `${product.id}_hero_${item}_${index}`}
            initialScrollIndex={activeImageIndex}
            getItemLayout={(_, index) => ({
              length: heroWidth,
              offset: heroWidth * index,
              index,
            })}
            onScrollToIndexFailed={() => {}}
            onMomentumScrollEnd={event => {
              const width = event.nativeEvent.layoutMeasurement.width;
              if (!width) return;
              const nextIndex = Math.round(event.nativeEvent.contentOffset.x / width);
              if (nextIndex !== productImageIndex) {
                onSetProductImageIndex(nextIndex);
              }
            }}
            renderItem={({item, index}) => (
              <Pressable
                style={{width: heroWidth, height: '100%'}}
                onPress={() => {
                  setFullscreenImageIndex(index);
                  setGalleryOpen(true);
                }}>
                {!loadedImages[`${product.id}_${index}_${item}`] ? (
                  <ShimmerBlock style={styles.productHeroShimmer} />
                ) : null}
                <Image
                  source={getImageSource(item, index, 'thumb')}
                  style={[styles.productHeroImage, !loadedImages[`${product.id}_${index}_${item}`] && styles.hiddenImage]}
                  resizeMode="cover"
                  fadeDuration={0}
                  onLoadEnd={() => {
                    handleImageLoad(item, index);
                  }}
                  onError={() => {
                    handleImageError(item, index, 'thumb');
                  }}
                />
              </Pressable>
            )}
          />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.productThumbRow}>
          {product.images.map((img, index) => (
            <TouchableOpacity
              key={`${product.id}_${index}`}
              onPress={() => {
                onSetProductImageIndex(index);
              }}>
              <View
                style={[
                  styles.productThumbWrap,
                  productImageIndex === index && styles.productThumbActive,
                ]}>
                {!loadedImages[`${product.id}_${index}_${img}`] ? <ShimmerBlock style={styles.productThumbShimmer} /> : null}
                {failedImages[`${product.id}_${index}_${img}`] ? (
                  <View style={[styles.productThumbImage, styles.productImageFallback]} />
                ) : (
                  <Image
                    source={getImageSource(img, index, 'thumb')}
                    style={[styles.productThumbImage, !loadedImages[`${product.id}_${index}_${img}`] && styles.hiddenImage]}
                    resizeMode="cover"
                    fadeDuration={0}
                    onLoadEnd={() => handleImageLoad(img, index)}
                    onError={() => handleImageError(img, index, 'thumb')}
                  />
                )}
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
        <View style={styles.galleryDotsRow}>
          {product.images.map((_, index) => (
            <View key={index} style={[styles.galleryDot, productImageIndex === index && styles.galleryDotActive]} />
          ))}
        </View>
        <Text style={styles.zoomHintText}>{t.zoomHint}</Text>

        <View style={styles.productTitleRow}>
          <Text style={styles.productTitle}>{product.name}</Text>
          <TouchableOpacity style={styles.productShareIconButton} onPress={() => onShareProduct(product)}>
            <Text style={styles.productShareIcon}>⤴</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.productMrpLarge}>{formatPrice(product.mrp)}</Text>
        <Text style={styles.productPriceLarge}>{formatPrice(product.sellingPrice)}</Text>

        {product.offerPercent > 0 ? (
          <Text style={styles.productOfferLarge}>{`${product.offerPercent}% ${t.off}`}</Text>
        ) : null}

        <Text style={styles.productDescription}>{productDescriptionText}</Text>

        <View style={styles.brandTrustCard}>
          <Text style={styles.brandTrustTitle}>{t.authorizedDealerTitle}</Text>
          <View style={styles.productTrustBadgeRow}>
            {trustBadges.map(item => (
              <View key={item.id} style={styles.productTrustBadge}>
                <Text style={styles.productTrustBadgeText}>{item.label}</Text>
              </View>
            ))}
          </View>
          <Text style={styles.brandTrustText}>{t.authorizedDealerText}</Text>
        </View>

        {detailPairs.length || product.tags.length ? (
          <View style={styles.sectionWrap}>
            <Text style={styles.sectionTitle}>{t.details}</Text>
            <View style={styles.specGrid}>
              {detailPairs.map(item => (
                <View key={item.label} style={styles.specCard}>
                  <Text style={styles.specIcon}>{item.icon}</Text>
                  <Text style={styles.specLabel}>{item.label}</Text>
                  <Text style={styles.specValue}>{item.value}</Text>
                </View>
              ))}
            </View>
            {product.tags.length ? (
              <View style={styles.tagsWrap}>
                {product.tags.map(tag => (
                  <View key={tag} style={styles.tagChip}>
                    <Text style={styles.tagChipText}>{tag}</Text>
                  </View>
                ))}
              </View>
            ) : null}
          </View>
        ) : null}

        {selectedVariantGroups.length ? (
          <View style={styles.sectionWrap}>
            <Text style={styles.sectionTitle}>{t.selectVariant}</Text>
            {selectedVariantGroups.map(group => (
              <View key={group.name} style={styles.variantGroupWrap}>
                <Text style={styles.variantGroupTitle}>{group.name}</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.variantChipRow}>
                  {group.options.map(option => {
                    const active = selectedVariantChoices[group.name] === option.label;
                    const optionMeta = getVariantOptionMeta(group.name, option.label);
                    return (
                      <TouchableOpacity
                        key={`${group.name}_${option.label}`}
                        style={[styles.variantChip, active && styles.variantChipActive]}
                        onPress={() => onSelectVariant(group.name, option.label)}>
                        <Text style={[styles.variantChipText, active && styles.variantChipTextActive]}>
                          {option.label}
                        </Text>
                        {(group.name === 'Thickness' ? optionMeta : option.price || option.mrp) ? (
                          <Text style={[styles.variantChipMeta, active && styles.variantChipTextActive]}>
                            {group.name === 'Thickness'
                              ? optionMeta
                              : formatPrice(option.price ?? option.mrp ?? product.sellingPrice)}
                          </Text>
                        ) : null}
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            ))}
            {selectedVariantSummary ? <Text style={styles.variantSummaryText}>{selectedVariantSummary}</Text> : null}
          </View>
        ) : null}

        {isMattress ? (
          <View style={styles.sectionWrap}>
            <Text style={styles.sectionTitle}>Product Detail</Text>
            <View style={styles.mattressDetailCard}>
              <View style={styles.mattressDetailTabsRow}>
                {MATTRESS_DETAIL_TABS.map(tab => {
                  const active = mattressDetailTab === tab;
                  return (
                    <TouchableOpacity
                      key={tab}
                      style={[styles.mattressDetailTabButton, active && styles.mattressDetailTabButtonActive]}
                      onPress={() => setMattressDetailTab(tab)}>
                      <Text style={[styles.mattressDetailTabText, active && styles.mattressDetailTabTextActive]}>
                        {tab}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {mattressDetailTab === 'Specifications' ? (
                <View style={styles.mattressSpecGrid}>
                  {mattressSpecifications.map(item => (
                    <View key={item.title} style={styles.mattressSpecCard}>
                      {item.icon ? <Text style={styles.mattressSpecIcon}>{item.icon}</Text> : null}
                      <Text style={styles.mattressSpecTitle}>{item.title}</Text>
                      <Text style={styles.mattressSpecValue}>{item.value}</Text>
                    </View>
                  ))}
                </View>
              ) : null}

              {mattressDetailTab === 'Product Policies' ? (
                <View style={styles.mattressSpecGrid}>
                  {mattressPolicies.map(item => (
                    <View key={item.title} style={styles.mattressSpecCard}>
                      {item.icon ? <Text style={styles.mattressSpecIcon}>{item.icon}</Text> : null}
                      <Text style={styles.mattressSpecTitle}>{item.title}</Text>
                      <Text style={styles.mattressSpecValue}>{item.value}</Text>
                    </View>
                  ))}
                </View>
              ) : null}
            </View>
          </View>
        ) : null}

        <View style={styles.sectionWrap}>
          <Text style={styles.sectionTitle}>{t.askQuestion}</Text>
          <View style={styles.noticeCard}>
            <Text style={styles.noticeText}>{t.askQuestionHint}</Text>
          </View>
          <TextInput
            value={questionInput}
            onChangeText={setQuestionInput}
            placeholder={t.yourQuestion}
            placeholderTextColor="#8D867D"
            multiline
            style={[styles.input, styles.textArea, styles.productQuestionInput]}
          />
          <TouchableOpacity
            style={styles.primaryAction}
            onPress={() => {
              const trimmed = questionInput.trim();
              if (!trimmed) return;
              onSubmitQuestion(trimmed);
              setQuestionInput('');
            }}>
            <Text style={styles.primaryActionText}>
              {questionSubmitting ? `${t.submitQuestion}...` : t.submitQuestion}
            </Text>
          </TouchableOpacity>

          <Text style={styles.productQuestionListTitle}>{t.customerQuestions}</Text>
          {productQuestions.length ? (
            productQuestions.map(item => (
              <View key={item.id} style={styles.questionCard}>
                <Text style={styles.questionPromptText}>{item.question}</Text>
                <Text style={styles.questionMetaText}>
                  {`${t.askedBy} ${item.customerName || t.customerLabel} • ${new Date(item.createdAtMs).toLocaleDateString()}`}
                </Text>
                {item.answer ? (
                  <View style={styles.questionAnswerCard}>
                    <Text style={styles.questionAnswerLabel}>{t.answerLabel}</Text>
                    <Text style={styles.questionAnswerText}>{item.answer}</Text>
                  </View>
                ) : null}
              </View>
            ))
          ) : (
            <Text style={styles.ratingSummary}>{t.noQuestionsYet}</Text>
          )}
        </View>

        <View style={styles.sectionWrap}>
          <Text style={styles.sectionTitle}>{t.ratingsAndReviews}</Text>
          <Text style={styles.ratingSummary}>
            {reviews.length ? `${averageRating.toFixed(1)} / 5 (${reviews.length})` : t.noReviews}
          </Text>
          {reviews.length ? <Text style={styles.reviewMeta}>{t.verifiedDeliveredReviews}</Text> : null}
          {reviews.slice(0, 3).map(item => (
            <View key={item.id} style={styles.reviewCard}>
              <Text style={styles.adminItemTitle}>{`${item.customerName} • ${item.rating}/5`}</Text>
              {item.photoUri ? <Image source={{uri: item.photoUri}} style={styles.reviewPhotoPreview} /> : null}
              <Text style={styles.noticeText}>{item.comment}</Text>
              <Text style={styles.reviewMeta}>{new Date(item.createdAtMs).toLocaleDateString()}</Text>
            </View>
          ))}
        </View>

        {relatedProducts.length ? (
          <View style={styles.sectionWrap}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>{t.relatedProducts}</Text>
            </View>
            <FlatList
              data={relatedProducts}
              horizontal
              showsHorizontalScrollIndicator={false}
              keyExtractor={item => item.id}
              contentContainerStyle={styles.horizontalListContent}
              renderItem={({item}) => (
                <ProductCard
                  item={item}
                  onPress={() => onOpenProduct(item)}
                  onAddToCart={() => onAddToCart(item)}
                  showAddButton
                  compact
                  onToggleWishlist={() => onToggleWishlist(item)}
                />
              )}
            />
          </View>
        ) : null}

        <Modal
          visible={galleryOpen}
          animationType="fade"
          presentationStyle="fullScreen"
          statusBarTranslucent
          onRequestClose={() => {
            setGalleryOpen(false);
            onSetProductImageIndex(fullscreenActiveIndex);
          }}>
          <View style={styles.fullscreenGalleryOverlay}>
            <TouchableOpacity
              style={styles.fullscreenCloseButton}
              onPress={() => {
                setGalleryOpen(false);
                onSetProductImageIndex(fullscreenActiveIndex);
              }}>
              <Text style={styles.fullscreenCloseButtonText}>{t.close || 'Close'}</Text>
            </TouchableOpacity>
            <View style={styles.galleryIndexBadge}>
              <Text style={styles.galleryIndexText}>{`${fullscreenActiveIndex + 1}/${product.images.length}`}</Text>
            </View>
            <FlatList
              data={product.images}
              horizontal
              pagingEnabled
              scrollEnabled={!fullscreenZoomed}
              showsHorizontalScrollIndicator={false}
              keyExtractor={(item, index) => `${product.id}_fullscreen_${item}_${index}`}
              getItemLayout={(_, index) => ({
                length: windowWidth,
                offset: windowWidth * index,
                index,
              })}
              initialScrollIndex={fullscreenActiveIndex}
              extraData={fullscreenActiveIndex}
              onScrollToIndexFailed={() => {}}
              onMomentumScrollEnd={event => {
                const width = event.nativeEvent.layoutMeasurement.width;
                if (!width) return;
                const nextIndex = Math.round(event.nativeEvent.contentOffset.x / width);
                setFullscreenImageIndex(nextIndex);
              }}
              renderItem={({item, index}) => (
                <View style={{width: windowWidth}}>
                  <ZoomableGalleryImage
                    item={item}
                    index={index}
                    source={getImageSource(item, index, 'full')}
                    onError={(uri, index) => handleImageError(uri, index, 'full')}
                    onZoomStateChange={setFullscreenZoomed}
                  />
                </View>
              )}
            />
          </View>
        </Modal>

        <TouchableOpacity style={styles.helpFabProduct} onPress={onNeedHelp}>
          <Text style={styles.helpFabText}>{t.needHelp}</Text>
        </TouchableOpacity>
      </ScrollView>

      <View style={styles.productBottomBar}>
        <View style={styles.productBottomPriceWrap}>
          <Text style={styles.productBottomPrice}>{formatPrice(product.sellingPrice)}</Text>
          {product.offerPercent > 0 ? (
            <Text style={styles.productBottomOffer}>{`${product.offerPercent}% ${t.off}`}</Text>
          ) : null}
        </View>
        <TouchableOpacity style={styles.productBottomPrimary} onPress={() => onAddToCart(product)}>
          <Text style={styles.primaryActionText}>{product.availability === 'out_of_stock' ? t.preBook : t.addToCart}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.productBottomSecondary} onPress={() => onBuyNow(product)}>
          <Text style={styles.secondaryActionText}>{t.buyNow}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
