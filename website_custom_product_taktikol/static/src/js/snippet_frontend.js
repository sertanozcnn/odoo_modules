/** @odoo-module **/

import { renderToElement } from "@web/core/utils/render";
import publicWidget from "@web/legacy/js/public/public_widget";
import { rpc } from "@web/core/network/rpc";
import { cookie } from "@web/core/browser/cookie";
import wSaleUtils from "@website_sale/js/website_sale_utils";

/**
 * Taktikol Product Snippet Frontend Widget
 *
 * Features:
 * - Dynamic product loading with filtering
 * - Odoo native wishlist/cart/quick view integration
 * - Image hover transition & variant switching
 * - Responsive grid layout
 * - Option watching from editor
 */
publicWidget.registry.TaktikolProductSnippet = publicWidget.Widget.extend({
  selector: ".s_taktikol_products",

  events: {
    "click .add-to-cart-btn": "_onAddToCart",
    "click .wishlist-btn": "_onToggleWishlist",
    "click .quick-view-btn": "_onQuickView",
    "click .compare-btn": "_onToggleCompare",
    "click .variant-swatch": "_onVariantClick",
    "mouseenter .variant-swatch": "_onVariantHover",
    "mouseleave .variant-swatch": "_onVariantLeave",
  },

  /**
   * Widget initialization
   */
  async willStart() {
    await this._super(...arguments);
    this.options = this._getOptionsFromAttributes();
    this.selectedVariants = {}; // Store selected variant per product
    await this._loadProducts();
  },

  /**
   * Setup after DOM ready
   */
  start() {
    this._watchOptionChanges();
    this._initializeWishlistState();
    this._initializeCompareState();
    return this._super(...arguments);
  },

  /**
   * Get snippet options from data attributes
   */
  _getOptionsFromAttributes() {
    const $section = this.$target;

    // Get category IDs (can be comma-separated string or empty)
    let categoryIds = $section.attr("data-category-ids") || "";
    if (categoryIds) {
      categoryIds = categoryIds
        .split(",")
        .map((id) => parseInt(id.trim()))
        .filter((id) => !isNaN(id));
    } else {
      categoryIds = null;
    }

    return {
      categoryIds: categoryIds,
      sortBy: $section.attr("data-sort-by") || "newest",
      limit: parseInt($section.attr("data-limit")) || 12,
      displayMode: $section.attr("data-display-mode") || "grid",
    };
  },

  /**
   * Load products from backend
   */
  async _loadProducts() {
    try {
      this._showLoading(true);

      const result = await rpc("/taktikol/get_products", {
        category_ids: this.options.categoryIds,
        sort_by: this.options.sortBy,
        limit: this.options.limit,
      });

      if (result && result.products && result.products.length > 0) {
        this.productsData = result;
        this._renderProducts();
        this._showEmpty(false);
      } else {
        this._showEmpty(true);
      }

      this._showLoading(false);
    } catch (error) {
      console.error("Error loading products:", error);
      this._showLoading(false);
      this._showEmpty(true);
      this._showNotification("Ürünler yüklenirken bir hata oluştu.", "error");
    }
  },

  /**
   * Render products using QWeb template (grid or carousel)
   */
  _renderProducts() {
    try {
      const displayMode = this.options.displayMode || "grid";
      const templateName =
        displayMode === "carousel"
          ? "website_custom_product_taktikol.product_carousel"
          : "website_custom_product_taktikol.product_cards";

      const content = renderToElement(templateName, {
        products: this.productsData.products,
        title: this.$target.attr("data-title") || "Öne Çıkan Ürünler",
      });

      this.$target.empty().html(content);

      // Re-attach event listeners after re-rendering
      this._watchOptionChanges();
      this._initializeWishlistState();
      this._initializeCompareState();

      // Initialize Swiper if carousel mode
      if (displayMode === "carousel") {
        this._initSwiper();
      }
    } catch (error) {
      console.error("Error rendering products:", error);
      this._showNotification(
        "Ürünler görüntülenirken bir hata oluştu.",
        "error"
      );
    }
  },

  /**
   * Load and initialize Swiper.js for carousel
   */
  async _initSwiper() {
    try {
      // Load Swiper CSS if not already loaded
      if (!document.querySelector('link[href*="swiper"]')) {
        const swiperCSS = document.createElement("link");
        swiperCSS.rel = "stylesheet";
        swiperCSS.href =
          "https://cdn.jsdelivr.net/npm/swiper@11/swiper-bundle.min.css";
        document.head.appendChild(swiperCSS);
      }

      // Load Swiper JS if not already loaded
      if (typeof window.Swiper === "undefined") {
        await new Promise((resolve, reject) => {
          const script = document.createElement("script");
          script.src =
            "https://cdn.jsdelivr.net/npm/swiper@11/swiper-bundle.min.js";
          script.onload = resolve;
          script.onerror = reject;
          document.body.appendChild(script);
        });
      }

      // Wait for DOM and CSS to be ready
      setTimeout(() => {
        this._createSwiperInstance();
      }, 100);
    } catch (error) {
      console.error("Error loading Swiper:", error);
    }
  },

  /**
   * Create Swiper instance with responsive config
   */
  _createSwiperInstance() {
    const swiperEl = this.$target.find(".taktikol-swiper")[0];
    if (!swiperEl || typeof window.Swiper === "undefined") {
      console.error("Swiper element or library not found");
      return;
    }

    // Destroy existing instance if any
    if (this.swiperInstance) {
      this.swiperInstance.destroy(true, true);
    }

    this.swiperInstance = new window.Swiper(swiperEl, {
      slidesPerView: 4,
      slidesPerGroup: 1,
      spaceBetween: 20,
      loop: false,
      autoplay: false,
      grabCursor: true,
      watchOverflow: true,

      // Navigation
      navigation: {
        nextEl: this.$target.find(".swiper-button-next")[0],
        prevEl: this.$target.find(".swiper-button-prev")[0],
      },

      // Pagination
      pagination: {
        el: this.$target.find(".swiper-pagination")[0],
        clickable: true,
        dynamicBullets: true,
      },

      // Responsive breakpoints
      breakpoints: {
        // Mobile
        320: {
          slidesPerView: 1,
          slidesPerGroup: 1,
          spaceBetween: 15,
        },
        // Tablet portrait
        576: {
          slidesPerView: 2,
          slidesPerGroup: 1,
          spaceBetween: 15,
        },
        // Tablet landscape
        768: {
          slidesPerView: 3,
          slidesPerGroup: 1,
          spaceBetween: 20,
        },
        // Desktop
        992: {
          slidesPerView: 4,
          slidesPerGroup: 1,
          spaceBetween: 20,
        },
        // Large desktop
        1200: {
          slidesPerView: 4,
          slidesPerGroup: 1,
          spaceBetween: 25,
        },
      },
    });

    console.log("Swiper initialized:", this.swiperInstance);
  },

  /**
   * Show/hide loading state
   */
  _showLoading(show) {
    const $loading = this.$(".loading-state");
    const $content = this.$(".taktikol-products-wrapper");

    if (show) {
      $loading.show();
      $content.hide();
    } else {
      $loading.hide();
      $content.show();
    }
  },

  /**
   * Show/hide empty state
   */
  _showEmpty(show) {
    const $empty = this.$(".empty-state");
    const $content = this.$(".taktikol-products-wrapper");

    if (show) {
      $empty.show();
      $content.hide();
    } else {
      $empty.hide();
      $content.show();
    }
  },

  /**
   * Watch for option changes from editor (using MutationObserver)
   */
  _watchOptionChanges() {
    if (this._observer) {
      this._observer.disconnect();
    }

    const $section = this.$target;
    if (!$section.length) return;

    this._observer = new MutationObserver((mutations) => {
      let shouldReload = false;

      mutations.forEach((mutation) => {
        if (mutation.type === "attributes") {
          const attrName = mutation.attributeName;
          if (attrName && attrName.startsWith("data-")) {
            shouldReload = true;
          }
        }
      });

      if (shouldReload) {
        clearTimeout(this._reloadTimeout);
        this._reloadTimeout = setTimeout(() => {
          this.options = this._getOptionsFromAttributes();
          this._loadProducts();
        }, 300);
      }
    });

    this._observer.observe($section[0], {
      attributes: true,
      attributeFilter: [
        "data-category-ids",
        "data-sort-by",
        "data-limit",
        "data-display-mode",
      ],
    });
  },

  /**
   * Add to Cart - Using Odoo native endpoint with navbar update
   */
  async _onAddToCart(ev) {
    ev.preventDefault();
    ev.stopPropagation();

    const $btn = $(ev.currentTarget);
    const productId = parseInt($btn.data("product-id"));

    if (!productId) {
      this._showNotification("Ürün bulunamadı", "error");
      return;
    }

    try {
      $btn.addClass("loading").prop("disabled", true);

      // Use Odoo's standard add to cart endpoint
      const result = await rpc("/shop/cart/update_json", {
        product_id: productId,
        add_qty: 1,
      });

      $btn.removeClass("loading").addClass("success");
      setTimeout(() => {
        $btn.removeClass("success").prop("disabled", false);
      }, 2000);

      // Update cart navbar using Odoo's utility
      if (typeof wSaleUtils !== "undefined" && result) {
        wSaleUtils.updateCartNavBar(result);

        // Animation to cart
        const $cartBtn = $("header .my_cart_quantity").closest("a").first();
        if ($cartBtn.length) {
          wSaleUtils.animateClone(
            $cartBtn,
            $btn.closest(".taktikol-product-card"),
            25,
            40
          );
        }
      }

      // Trigger native Odoo cart update event
      $(document).trigger("cart_update");

      this._showNotification("Ürün sepetinize eklendi", "success", {
        title: "Sepete Eklendi",
        actionText: "SEPETE GİT",
        actionUrl: "/shop/cart",
      });
    } catch (error) {
      console.error("Error adding to cart:", error);
      $btn.removeClass("loading").prop("disabled", false);
      this._showNotification("Sepete eklenirken bir hata oluştu.", "error");
    }
  },

  /**
   * Toggle Wishlist - Using Odoo native RPC endpoints
   */
  async _onToggleWishlist(ev) {
    ev.preventDefault();
    ev.stopPropagation();

    const $btn = $(ev.currentTarget);
    const productId = parseInt($btn.data("product-product-id"));
    const isActive = $btn.hasClass("active");

    if (!productId) {
      console.error("No product-product-id found");
      this._showNotification("Ürün bulunamadı", "error");
      return;
    }

    try {
      $btn.addClass("loading");

      if (isActive) {
        // Remove from wishlist via RPC (kullanıcı girişli ise)
        try {
          // Önce RPC ile backend'den kaldır
          const wishId = await rpc("/shop/wishlist/remove/" + productId);

          // SessionStorage'ı güncelle
          let wishlistIds = JSON.parse(
            sessionStorage.getItem("website_sale_wishlist_product_ids") || "[]"
          );
          wishlistIds = wishlistIds.filter((id) => id !== productId);
          sessionStorage.setItem(
            "website_sale_wishlist_product_ids",
            JSON.stringify(wishlistIds)
          );

          // UI güncelle
          $btn.removeClass("loading active");
          $btn.find("i").removeClass("fa-heart").addClass("fa-heart-o");
          this._updateWishlistCounter(wishlistIds.length);

          // Navbar'daki wishlist badge'ini güncelle
          this._refreshWishlistNavbar();

          this._showNotification("Ürün favorilerden çıkarıldı", "info");
        } catch (removeError) {
          console.error("Wishlist remove error:", removeError);
          // RPC hatası olsa bile UI'dan kaldır (kullanıcı deneyimi için)
          $btn.removeClass("loading active");
          $btn.find("i").removeClass("fa-heart").addClass("fa-heart-o");
          this._showNotification("Ürün favorilerden çıkarıldı", "info");
        }
      } else {
        // Add to wishlist via Odoo RPC
        try {
          await rpc("/shop/wishlist/add", {
            product_id: productId,
          });

          // Update sessionStorage
          let wishlistIds = JSON.parse(
            sessionStorage.getItem("website_sale_wishlist_product_ids") || "[]"
          );
          if (!wishlistIds.includes(productId)) {
            wishlistIds.push(productId);
            sessionStorage.setItem(
              "website_sale_wishlist_product_ids",
              JSON.stringify(wishlistIds)
            );
          }

          $btn.removeClass("loading").addClass("active");
          $btn.find("i").removeClass("fa-heart-o").addClass("fa-heart");
          this._updateWishlistCounter(wishlistIds.length);

          // Navbar'daki wishlist badge'ini güncelle
          this._refreshWishlistNavbar();

          // Animation to navbar
          const $navBtn = $("header .o_wsale_my_wish").first();
          if ($navBtn.length && typeof wSaleUtils !== "undefined") {
            wSaleUtils.animateClone(
              $navBtn,
              $btn.closest(".taktikol-product-card"),
              25,
              40
            );
          }

          this._showNotification("Ürün favorilere eklendi", "success", {
            title: "Favorilere Eklendi",
            actionText: "FAVORİLERE GİT",
            actionUrl: "/shop/wishlist",
          });
        } catch (rpcError) {
          console.error("Wishlist RPC error:", rpcError);
          $btn.removeClass("loading");
          this._showNotification(
            "Favorilere eklenemedi. Giriş yapmanız gerekebilir.",
            "error",
            {
              actionText: "GİRİŞ YAP",
              actionUrl: "/web/login",
            }
          );
        }
      }
    } catch (error) {
      console.error("Wishlist error:", error);
      $btn.removeClass("loading");
      this._showNotification("Bir hata oluştu.", "error");
    }
  },

  /**
   * Refresh wishlist navbar counter from backend
   */
  async _refreshWishlistNavbar() {
    try {
      // Backend'den güncel wishlist sayısını al
      const result = await rpc("/shop/wishlist/count");
      if (result && typeof result.count !== "undefined") {
        this._updateWishlistCounter(result.count);
      }
    } catch (error) {
      console.log("Could not refresh wishlist counter:", error);
    }
  },

  /**
   * Update wishlist counter in navbar
   */
  _updateWishlistCounter(count) {
    $("header .my_wish_quantity").text(count);
    const $wishBtn = $(".o_wsale_my_wish");
    if ($wishBtn.hasClass("o_wsale_my_wish_hide_empty")) {
      $wishBtn.toggleClass("d-none", count === 0);
    }
  },

  /**
   * Initialize wishlist state from Odoo sessionStorage
   */
  _initializeWishlistState() {
    try {
      const wishlistIds = JSON.parse(
        sessionStorage.getItem("website_sale_wishlist_product_ids") || "[]"
      );
      wishlistIds.forEach((productId) => {
        this.$(`.wishlist-btn[data-product-product-id="${productId}"]`)
          .addClass("active")
          .find("i")
          .removeClass("fa-heart-o")
          .addClass("fa-heart");
      });
    } catch (error) {
      console.log("Wishlist state not available");
    }
  },

  /**
   * Initialize compare state from Odoo cookie
   */
  _initializeCompareState() {
    try {
      const compareIds = JSON.parse(
        cookie.get("comparelist_product_ids") || "[]"
      );
      compareIds.forEach((productId) => {
        this.$(`.compare-btn[data-product-product-id="${productId}"]`).addClass(
          "active"
        );
      });
    } catch (error) {
      console.log("Compare state not available");
    }
  },

  /**
   * Variant swatch click - select variant and update image
   */
  _onVariantClick(ev) {
    ev.preventDefault();
    ev.stopPropagation();

    const $swatch = $(ev.currentTarget);
    const $card = $swatch.closest(".taktikol-product-card");
    const productId = $card.data("product-id");
    const variantImage = $swatch.data("image");
    const variantProductId = $swatch.data("variant-id");

    // Update selected state
    $card.find(".variant-swatch").removeClass("active");
    $swatch.addClass("active");

    // Store selected variant
    this.selectedVariants[productId] = {
      image: variantImage,
      variantId: variantProductId,
      name: $swatch.attr("title"),
    };

    // Update product image permanently
    if (variantImage) {
      const $img = $card.find(".product-img-primary");
      $img.attr("src", variantImage);
      // Update original-src to new selected image
      $img.data("original-src", variantImage);
    }

    // Update product IDs for add to cart/wishlist/compare buttons
    if (variantProductId) {
      $card.find(".add-to-cart-btn").data("product-id", variantProductId);
      $card.find(".wishlist-btn").data("product-product-id", variantProductId);
      $card.find(".compare-btn").data("product-product-id", variantProductId);
    }
  },

  /**
   * Variant swatch hover - preview image
   */
  _onVariantHover(ev) {
    const $swatch = $(ev.currentTarget);
    const $card = $swatch.closest(".taktikol-product-card");
    const variantImage = $swatch.data("image");

    if (variantImage) {
      const $img = $card.find(".product-img-primary");
      // Store original image for restore
      if (!$img.data("original-src")) {
        $img.data("original-src", $img.attr("src"));
      }
      $img.attr("src", variantImage);
    }
  },

  /**
   * Variant swatch leave - restore original image if not selected
   */
  _onVariantLeave(ev) {
    const $swatch = $(ev.currentTarget);
    const $card = $swatch.closest(".taktikol-product-card");
    const productId = $card.data("product-id");

    // If this variant is selected, don't restore
    if ($swatch.hasClass("active")) return;

    const $img = $card.find(".product-img-primary");
    const originalSrc = $img.data("original-src");

    // Restore to original
    if (originalSrc) {
      $img.attr("src", originalSrc);
    }
  },

  /**
   * Quick View Modal
   */
  async _onQuickView(ev) {
    ev.preventDefault();
    ev.stopPropagation();

    const $btn = $(ev.currentTarget);
    const productId = $btn.data("product-id");

    try {
      // Find product in current data
      const product = this.productsData.products.find(
        (p) => p.id === productId
      );

      if (!product) {
        window.location.href = `/shop/product/${productId}`;
        return;
      }

      // Render modal using QWeb template
      const modalHtml = renderToElement(
        "website_custom_product_taktikol.quick_view_modal",
        { product: product }
      );

      // Remove existing modal if any
      $(".taktikol-quick-view-modal").remove();

      // Add modal to body
      $("body").append(modalHtml);

      // Show modal using Bootstrap 5
      const $modal = $(".taktikol-quick-view-modal");
      const modalElement = $modal[0];

      if (typeof bootstrap !== "undefined" && bootstrap.Modal) {
        const modal = new bootstrap.Modal(modalElement);
        modal.show();
      } else {
        $modal.modal("show");
      }

      // Setup modal event handlers
      this._setupModalEventHandlers($modal, product);
    } catch (error) {
      console.error("Error opening quick view:", error);
      window.location.href = `/shop/product/${productId}`;
    }
  },

  /**
   * Setup event handlers for quick view modal
   */
  _setupModalEventHandlers($modal, product) {
    // Quantity increment/decrement
    $modal.find(".qty-plus").on("click", function () {
      const $input = $(this).siblings(".qty-input");
      let val = parseInt($input.val()) || 1;
      $input.val(val + 1);
    });

    $modal.find(".qty-minus").on("click", function () {
      const $input = $(this).siblings(".qty-input");
      let val = parseInt($input.val()) || 1;
      if (val > 1) {
        $input.val(val - 1);
      }
    });

    // Add to cart from modal
    $modal.find(".modal-add-to-cart").on("click", async (ev) => {
      const $btn = $(ev.currentTarget);
      const qty = parseInt($modal.find(".qty-input").val()) || 1;

      try {
        $btn.addClass("loading").prop("disabled", true);

        await rpc("/shop/cart/update_json", {
          product_id: product.id,
          add_qty: qty,
        });

        // Close modal
        if (typeof bootstrap !== "undefined" && bootstrap.Modal) {
          const modal = bootstrap.Modal.getInstance($modal[0]);
          if (modal) modal.hide();
        } else {
          $modal.modal("hide");
        }

        setTimeout(() => $(".taktikol-quick-view-modal").remove(), 300);

        $(document).trigger("cart_update");
        this._showNotification(`${qty} ürün sepete eklendi!`, "success");
      } catch (error) {
        console.error("Error adding to cart:", error);
        $btn.removeClass("loading").prop("disabled", false);
        this._showNotification("Sepete eklenirken bir hata oluştu.", "error");
      }
    });

    // Wishlist from modal
    $modal.find(".modal-wishlist-btn").on("click", (ev) => {
      this._onToggleWishlist(ev);
    });

    // Clean up on modal close
    $modal.on("hidden.bs.modal", function () {
      $(this).remove();
    });
  },

  /**
   * Toggle Compare - Using Odoo native cookie storage
   */
  _onToggleCompare(ev) {
    ev.preventDefault();
    ev.stopPropagation();

    const $btn = $(ev.currentTarget);
    const productId = parseInt($btn.data("product-product-id"));

    if (!productId) {
      console.error("No product-product-id found for compare");
      this._showNotification("Ürün bulunamadı", "error");
      return;
    }

    // Get compare list from Odoo cookie
    let compareList = [];
    try {
      compareList = JSON.parse(cookie.get("comparelist_product_ids") || "[]");
      if (!Array.isArray(compareList)) compareList = [];
    } catch (e) {
      compareList = [];
    }

    const index = compareList.indexOf(productId);

    if (index > -1) {
      // Remove from compare
      compareList.splice(index, 1);
      $btn.removeClass("active");

      // Update cookie
      cookie.set(
        "comparelist_product_ids",
        JSON.stringify(compareList),
        24 * 60 * 60 * 365,
        "required"
      );
      this._updateComparePanel(compareList);

      this._showNotification("Ürün karşılaştırmadan çıkarıldı", "info");
    } else {
      // Add to compare (max 4)
      if (compareList.length >= 4) {
        this._showNotification(
          "En fazla 4 ürün karşılaştırabilirsiniz",
          "warning",
          {
            title: "Limit Aşıldı",
            actionText: "KARŞILAŞTIR",
            actionUrl:
              "/shop/compare?products=" +
              encodeURIComponent(compareList.join(",")),
          }
        );
        return;
      }

      compareList.push(productId);
      $btn.addClass("active");

      // Update cookie
      cookie.set(
        "comparelist_product_ids",
        JSON.stringify(compareList),
        24 * 60 * 60 * 365,
        "required"
      );
      this._updateComparePanel(compareList);

      // Animation to compare panel
      const $comparePanel = $("#comparelist .o_product_panel_header").first();
      if ($comparePanel.length && typeof wSaleUtils !== "undefined") {
        wSaleUtils.animateClone(
          $comparePanel,
          $btn.closest(".taktikol-product-card"),
          -50,
          10
        );
      }

      this._showNotification("Ürün karşılaştırmaya eklendi", "success", {
        title: "Karşılaştırmaya Eklendi",
        actionText: "KARŞILAŞTIR",
        actionUrl:
          "/shop/compare?products=" + encodeURIComponent(compareList.join(",")),
      });
    }
  },

  /**
   * Update Odoo compare panel
   */
  _updateComparePanel(compareList) {
    // Update compare counter
    $(".o_product_feature_panel .o_product_circle").text(compareList.length);

    // Show/hide compare panel
    if (compareList.length === 0) {
      $(".o_product_feature_panel").removeClass("d-md-block");
    } else {
      $(".o_product_feature_panel").addClass("d-md-block");

      // Update compare button URL
      if (compareList.length >= 2) {
        $(".o_comparelist_button").addClass("d-md-block");
        $(".o_comparelist_button a").attr(
          "href",
          "/shop/compare?products=" + encodeURIComponent(compareList.join(","))
        );
      } else {
        $(".o_comparelist_button").removeClass("d-md-block");
      }
    }
  },

  /**
   * Show snackbar notification (like comparison snackbar)
   * @param {string} message - Main message
   * @param {string} type - 'success', 'error', 'warning', 'info'
   * @param {Object} options - { title, actionText, actionUrl, autoClose }
   */
  _showNotification(message, type = "info", options = {}) {
    const {
      title = null,
      actionText = null,
      actionUrl = null,
      autoClose = 5000,
    } = options;

    // Remove existing snackbar
    $(".taktikol-snackbar").remove();

    // Determine icon based on type
    const iconMap = {
      success: "fa fa-check-circle",
      error: "fa fa-times-circle",
      warning: "fa fa-exclamation-circle",
      info: "fa fa-info-circle",
    };

    // Build title if not provided
    const displayTitle = title || this._getDefaultTitle(type);

    const $snackbar = $(`
            <div class="taktikol-snackbar">
                <div class="snackbar-icon ${type}">
                    <i class="${iconMap[type] || iconMap.info}"></i>
                </div>
                <div class="snackbar-content">
                    <div class="snackbar-title">${displayTitle}</div>
                    <div class="snackbar-message">${message}</div>
                </div>
                <div class="snackbar-actions">
                    ${
                      actionText && actionUrl
                        ? `<a href="${actionUrl}" class="snackbar-btn view-btn">${actionText}</a>`
                        : ""
                    }
                    <button class="snackbar-btn close-btn">KAPAT</button>
                </div>
            </div>
        `);

    $("body").append($snackbar);

    // Show animation
    setTimeout(() => {
      $snackbar.addClass("show");
    }, 50);

    // Close button handler
    $snackbar.find(".close-btn").on("click", () => {
      this._hideSnackbar($snackbar);
    });

    // Auto close
    if (autoClose) {
      setTimeout(() => {
        this._hideSnackbar($snackbar);
      }, autoClose);
    }
  },

  /**
   * Get default title based on notification type
   */
  _getDefaultTitle(type) {
    const titles = {
      success: "Başarılı",
      error: "Hata",
      warning: "Uyarı",
      info: "Bilgi",
    };
    return titles[type] || "Bilgi";
  },

  /**
   * Hide and remove snackbar
   */
  _hideSnackbar($snackbar) {
    $snackbar.removeClass("show");
    setTimeout(() => $snackbar.remove(), 300);
  },

  /**
   * Cleanup on destroy
   */
  destroy() {
    if (this._observer) {
      this._observer.disconnect();
    }
    clearTimeout(this._reloadTimeout);
    this._super(...arguments);
  },
});

export default publicWidget.registry.TaktikolProductSnippet;
