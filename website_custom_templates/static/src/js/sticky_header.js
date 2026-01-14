/** @odoo-module **/

import publicWidget from "@web/legacy/js/public/public_widget";

/**
 * Odoo'nun standart menü widget'larını custom header için devre dışı bırak.
 * Bu, menu.js'deki _moveMegaMenu, _onMegaMenuClick ve _updateActiveMenuLinks hatalarını önler.
 */

// Güvenli widget override helper
const safeExtendWidget = (widgetName, newSelector, methodOverrides = {}) => {
  try {
    if (publicWidget.registry[widgetName]) {
      const OriginalWidget = publicWidget.registry[widgetName];
      publicWidget.registry[widgetName] = OriginalWidget.extend({
        selector: newSelector,
        ...methodOverrides,
      });
    }
  } catch (e) {
    console.warn(`[PolisHeader] Could not override ${widgetName}:`, e);
  }
};

// NavBar widget'ını custom header için devre dışı bırak
safeExtendWidget("NavBar", ".o_main_navbar:not(.o_header_polis .o_main_navbar)");

// WebsiteNavbar widget'ını custom header için devre dışı bırak
safeExtendWidget("WebsiteNavbar", "#oe_main_menu_navbar:not(.o_header_polis #oe_main_menu_navbar)");

// MenuWebsiteMegaMenu widget'ını custom header için devre dışı bırak
safeExtendWidget("MenuWebsiteMegaMenu", "#top_menu:not(.o_header_polis #top_menu)");

// StandardWebsiteNavbar widget'ını custom header için devre dışı bırak
// _updateActiveMenuLinks hatasını önlemek için method override ekliyoruz
safeExtendWidget("StandardWebsiteNavbar", "header:not(.o_header_polis)", {
  _updateActiveMenuLinks: function () {
    // Güvenli versiyon - element yoksa hata vermez
    try {
      const menuLinks = this.el?.querySelectorAll?.(".nav-link, .dropdown-item");
      if (!menuLinks) return;
      
      menuLinks.forEach((link) => {
        if (link && link.classList) {
          link.classList.remove("active");
          if (link.href && window.location.href.includes(link.getAttribute("href"))) {
            link.classList.add("active");
          }
        }
      });
    } catch (e) {
      console.warn("[PolisHeader] _updateActiveMenuLinks error prevented:", e);
    }
  },
});

/**
 * Polis Header Sticky ve Menü Yönetimi
 * Odoo 18 standartlarına uyumlu, hata vermeyen temiz yapı.
 */
publicWidget.registry.PolisHeaderSticky = publicWidget.Widget.extend({
  selector: "header#top.o_header_polis",

  start: function () {
    this._super.apply(this, arguments);
    console.log(
      "[PolisHeader] Widget started on:",
      this.el,
      "Element ID:",
      this.el.id
    );
    this._destroyBootstrapDropdowns();
    this._cleanupOdooEvents();
    this._initStickyHeader();
    this._setupDesktopMenu();
    this._setupMobileMenu();
  },

  /**
   * Bootstrap Dropdown instance'larını destroy et (sadece menü için)
   * Profile, cart gibi dropdown'ları korur
   */
  _destroyBootstrapDropdowns: function () {
    const megaMenuContainer = this.el.querySelector(".polis-mega-menu");
    if (!megaMenuContainer) return;

    const dropdownToggles = megaMenuContainer.querySelectorAll(
      '[data-bs-toggle="dropdown"], .dropdown-toggle'
    );

    dropdownToggles.forEach((toggle) => {
      if (window.bootstrap && window.bootstrap.Dropdown) {
        const instance = window.bootstrap.Dropdown.getInstance(toggle);
        if (instance) {
          instance.dispose();
        }
      }

      if (window.$ && $(toggle).length) {
        const $toggle = $(toggle);
        if ($toggle.data("bs.dropdown")) {
          $toggle.dropdown("dispose");
        }
      }

      toggle.removeAttribute("data-bs-toggle");
      toggle.removeAttribute("data-bs-auto-close");
      toggle.removeAttribute("aria-expanded");
      toggle.classList.remove("dropdown-toggle");

      if (window.$ && $(toggle).length) {
        $(toggle).off("click.bs.dropdown");
      }
    });
  },

  /**
   * Odoo'nun event listener'larını temizle
   */
  _cleanupOdooEvents: function () {
    const megaMenuToggles = this.el.querySelectorAll(
      ".o_mega_menu_toggle, .nav-link"
    );

    megaMenuToggles.forEach((el) => {
      if (window.$ && $(el).length) {
        $(el).off(
          "click.OdooWebsiteNavbar click.bs.dropdown mouseenter mouseleave"
        );
      }
    });
  },

  /**
   * Desktop Mega Menü - Hover ile açılma
   */
  _setupDesktopMenu: function () {
    const desktopMenu = this.el.querySelector(".polis-mega-menu");
    if (!desktopMenu) return;

    // nav-item'ları bul (Odoo structure)
    const navItems = desktopMenu.querySelectorAll(".nav-item.dropdown");

    navItems.forEach((item) => {
      const link = item.querySelector(":scope > .nav-link");
      const menu = item.querySelector(
        ":scope > .dropdown-menu, :scope > .o_mega_menu"
      );

      if (link && menu) {
        link.addEventListener("click", (e) => {
          const href = link.getAttribute("href");
          if (!href || href === "#" || href === "javascript:void(0)") {
            e.preventDefault();
            e.stopPropagation();
          }
        });

        item.addEventListener("mouseenter", () => {
          menu.classList.add("show");
        });

        item.addEventListener("mouseleave", () => {
          menu.classList.remove("show");
        });
      }
    });
  },

  /**
   * Sticky Header - Topbar ve Marquee gizleme ile
   */
  _initStickyHeader: function () {
    const self = this;

    // Sticky wrapper'ı bul
    const stickyWrapper = self.el.querySelector("#polis_sticky_header");
    if (!stickyWrapper) {
      console.warn(
        "[PolisHeader] Sticky wrapper (#polis_sticky_header) bulunamadı"
      );
      return;
    }

    // Topbar ve Marquee'yi bul (header içinde)
    const topbar = self.el.querySelector(".polis-topbar");
    const marquee = self.el.querySelector(".polis-marquee-banner");

    console.log("[PolisHeader] Sticky header initialized:", {
      wrapper: !!stickyWrapper,
      topbar: !!topbar,
      topbarHeight: topbar ? topbar.offsetHeight : 0,
      marquee: !!marquee,
      marqueeHeight: marquee ? marquee.offsetHeight : 0,
    });

    // Placeholder oluştur
    const placeholder = document.createElement("div");
    placeholder.className = "sticky-placeholder";
    placeholder.style.display = "none";
    stickyWrapper.parentNode.insertBefore(placeholder, stickyWrapper);

    // Scroll threshold hesapla
    const getScrollThreshold = () => {
      let threshold = 0;
      if (topbar) threshold += topbar.offsetHeight;
      if (marquee) threshold += marquee.offsetHeight;
      console.log("[PolisHeader] Scroll threshold:", threshold);
      return threshold;
    };

    // Scroll handler
    const handleScroll = () => {
      const scrollTop =
        window.pageYOffset || document.documentElement.scrollTop;
      const threshold = getScrollThreshold();

      if (scrollTop > threshold) {
        // Sticky aktif et
        if (!stickyWrapper.classList.contains("is-fixed")) {
          console.log("[PolisHeader] Activating sticky header");
          placeholder.style.height = stickyWrapper.offsetHeight + "px";
          placeholder.style.display = "block";
          stickyWrapper.classList.add("is-fixed");

          stickyWrapper.style.position = "fixed";
          stickyWrapper.style.top = "0";
          stickyWrapper.style.left = "0";
          stickyWrapper.style.right = "0";
          stickyWrapper.style.width = "100%";
          stickyWrapper.style.zIndex = "1030";
        }

        // Topbar gizle
        if (topbar && topbar.style.display !== "none") {
          console.log("[PolisHeader] Hiding topbar");
          topbar.style.display = "none";
        }

        // Marquee gizle
        if (marquee && marquee.style.display !== "none") {
          console.log("[PolisHeader] Hiding marquee");
          marquee.style.display = "none";
        }
      } else {
        // Sticky deaktif et
        if (stickyWrapper.classList.contains("is-fixed")) {
          console.log("[PolisHeader] Deactivating sticky header");
          stickyWrapper.classList.remove("is-fixed");
          placeholder.style.display = "none";

          stickyWrapper.style.position = "";
          stickyWrapper.style.top = "";
          stickyWrapper.style.left = "";
          stickyWrapper.style.right = "";
          stickyWrapper.style.width = "";
          stickyWrapper.style.zIndex = "";
        }

        // Topbar göster
        if (topbar && topbar.style.display === "none") {
          console.log("[PolisHeader] Showing topbar");
          topbar.style.display = "";
        }

        // Marquee göster
        if (marquee && marquee.style.display === "none") {
          console.log("[PolisHeader] Showing marquee");
          marquee.style.display = "";
        }
      }
    };

    // Scroll listener'ı ekle
    window.addEventListener("scroll", handleScroll, { passive: true });

    // İlk load'da kontrol et
    handleScroll();
  },

  /**
   * Mobil Menü Yönetimi
   */
  _setupMobileMenu: function () {
    const mobileContainer =
      this.el.querySelector("#top_menu_collapse_mobile") ||
      this.el.querySelector("#mobile_menu_polis");
    if (!mobileContainer) return;

    const allLinks = mobileContainer.querySelectorAll("a, .nav-link");
    allLinks.forEach((link) => {
      if (window.$ && $(link).length) {
        $(link).off();
      }
      link.removeAttribute("data-trigger");
      link.removeAttribute("data-bs-toggle");
      link.removeAttribute("data-bs-target");
      link.classList.remove("o_mega_menu_toggle");
      link.classList.remove("dropdown-toggle");
    });

    const navItems = mobileContainer.querySelectorAll(".nav-item");

    navItems.forEach((item) => {
      const link = item.querySelector(":scope > a.nav-link");
      const menu = item.querySelector(
        ":scope > .dropdown-menu, :scope > .o_mega_menu"
      );

      if (link && menu) {
        const newLink = link.cloneNode(true);
        link.parentNode.replaceChild(newLink, link);

        newLink.addEventListener(
          "click",
          (e) => {
            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();

            const isOpen = menu.classList.contains("show");

            mobileContainer
              .querySelectorAll(".dropdown-menu.show, .o_mega_menu.show")
              .forEach((m) => {
                if (m !== menu) {
                  m.classList.remove("show");
                  const parentItem = m.closest(".nav-item");
                  if (parentItem) {
                    parentItem.classList.remove("show");
                  }
                }
              });

            menu.classList.toggle("show", !isOpen);
            item.classList.toggle("show", !isOpen);

            return false;
          },
          true
        );
      }
    });
  },
});

export default publicWidget.registry.PolisHeaderSticky;
