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
safeExtendWidget(
  "NavBar",
  ".o_main_navbar:not(.o_header_polis .o_main_navbar)"
);

// WebsiteNavbar widget'ını custom header için devre dışı bırak
safeExtendWidget(
  "WebsiteNavbar",
  "#oe_main_menu_navbar:not(.o_header_polis #oe_main_menu_navbar)"
);

// MenuWebsiteMegaMenu widget'ını custom header için devre dışı bırak
safeExtendWidget(
  "MenuWebsiteMegaMenu",
  "#top_menu:not(.o_header_polis #top_menu)"
);

// StandardWebsiteNavbar widget'ını custom header için devre dışı bırak
safeExtendWidget("StandardWebsiteNavbar", "header:not(.o_header_polis)", {
  _updateActiveMenuLinks: function () {
    try {
      const menuLinks = this.el?.querySelectorAll?.(
        ".nav-link, .dropdown-item"
      );
      if (!menuLinks) return;

      menuLinks.forEach((link) => {
        if (link && link.classList) {
          link.classList.remove("active");
          if (
            link.href &&
            window.location.href.includes(link.getAttribute("href"))
          ) {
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
 * Polis Header - Basit ve Çalışan Çözüm
 * - Mega Menu: Basit hover ile açılır/kapanır
 * - Profile Dropdown: Bootstrap native click ile çalışır
 * - Website Editor: Menüler açık kalır
 */
publicWidget.registry.PolisHeaderSticky = publicWidget.Widget.extend({
  selector: "header#top.o_header_polis",

  start: function () {
    this._super.apply(this, arguments);
    console.log("[PolisHeader] Widget started");

    this._destroyBootstrapDropdowns();
    this._cleanupOdooEvents();
    this._initStickyHeader();
    this._setupDesktopMenu();
    this._setupProfileDropdown(); // Profile dropdown için CLICK (HOVER değil)
    this._setupMobileMenu();
  },

  /**
   * Bootstrap Dropdown instance'larını destroy et (sadece menü için)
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
   * Desktop Mega Menü - HOVER ile açılma (basit)
   */
  _setupDesktopMenu: function () {
    const desktopMenu = this.el.querySelector(".polis-mega-menu");
    if (!desktopMenu) return;

    const navItems = desktopMenu.querySelectorAll(".nav-item.dropdown");

    navItems.forEach((item) => {
      const link = item.querySelector(":scope > .nav-link");
      const menu = item.querySelector(
        ":scope > .dropdown-menu, :scope > .o_mega_menu"
      );

      if (link && menu) {
        // Link click - preventDefault
        link.addEventListener("click", (e) => {
          const href = link.getAttribute("href");
          if (!href || href === "#" || href === "javascript:void(0)") {
            e.preventDefault();
            e.stopPropagation();
          }
        });

        // Basit hover - açma
        item.addEventListener("mouseenter", () => {
          menu.classList.add("show");
        });

        // Basit hover - kapatma
        item.addEventListener("mouseleave", () => {
          menu.classList.remove("show");
        });
      }
    });
  },

  /**
   * Profile Dropdown - Sadece CLICK ile açılma (HOVER YOK)
   * Bootstrap native dropdown davranışını kullan
   * KRİTİK: Hover event'leri tamamen devre dışı
   */
  _setupProfileDropdown: function () {
    const headerIcons = this.el.querySelector(".header-icons");
    if (!headerIcons) return;

    const profileDropdown = headerIcons.querySelector(".dropdown");
    if (!profileDropdown) return;

    const dropdownToggle = profileDropdown.querySelector(".dropdown-toggle");
    const dropdownMenu = profileDropdown.querySelector(".dropdown-menu");

    if (!dropdownToggle || !dropdownMenu) return;

    console.log("[PolisHeader] Profile dropdown - Click only mode active");

    // KRİTİK: Tüm hover event'lerini engelle
    profileDropdown.addEventListener("mouseenter", (e) => {
      e.stopPropagation();
      // Hover ile açılma YOK
    });

    profileDropdown.addEventListener("mouseleave", (e) => {
      e.stopPropagation();
      // Hover ile kapanma YOK
    });

    dropdownMenu.addEventListener("mouseenter", (e) => {
      e.stopPropagation();
    });

    dropdownMenu.addEventListener("mouseleave", (e) => {
      e.stopPropagation();
    });

    // Bootstrap native click davranışını koru (data-bs-toggle="dropdown" zaten var)
    // Dropdown dışına tıklanınca kapat
    document.addEventListener("click", (e) => {
      if (!profileDropdown.contains(e.target)) {
        dropdownMenu.classList.remove("show");
        dropdownToggle.setAttribute("aria-expanded", "false");
      }
    });
  },

  /**
   * Sticky Header - Topbar ve Marquee gizleme ile
   */
  _initStickyHeader: function () {
    const self = this;
    const stickyWrapper = self.el.querySelector("#polis_sticky_header");
    if (!stickyWrapper) {
      console.warn(
        "[PolisHeader] Sticky wrapper (#polis_sticky_header) bulunamadı"
      );
      return;
    }

    const topbar = self.el.querySelector(".polis-topbar");
    const marquee = self.el.querySelector(".polis-marquee-banner");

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
      return threshold;
    };

    // Scroll handler
    const handleScroll = () => {
      const scrollTop =
        window.pageYOffset || document.documentElement.scrollTop;
      const threshold = getScrollThreshold();

      if (scrollTop > threshold) {
        if (!stickyWrapper.classList.contains("is-fixed")) {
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

        if (topbar && topbar.style.display !== "none") {
          topbar.style.display = "none";
        }

        if (marquee && marquee.style.display !== "none") {
          marquee.style.display = "none";
        }
      } else {
        if (stickyWrapper.classList.contains("is-fixed")) {
          stickyWrapper.classList.remove("is-fixed");
          placeholder.style.display = "none";

          stickyWrapper.style.position = "";
          stickyWrapper.style.top = "";
          stickyWrapper.style.left = "";
          stickyWrapper.style.right = "";
          stickyWrapper.style.width = "";
          stickyWrapper.style.zIndex = "";
        }

        if (topbar && topbar.style.display === "none") {
          topbar.style.display = "";
        }

        if (marquee && marquee.style.display === "none") {
          marquee.style.display = "";
        }
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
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
