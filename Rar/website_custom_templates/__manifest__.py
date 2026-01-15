# -*- coding: utf-8 -*-
{
    'name': 'Website Custom Header Footer',
    'version': '18.0.2.0.2',
    'category': 'Website',
    'summary': 'Özel Header ve Footer Template\'leri - Odoo Native Uyumlu',
    'description': """
        Website için özelleştirilmiş header ve footer template'leri.
        
        ÖZELLİKLER:
        -----------
        ✓ Modern ve şık header tasarımı
        ✓ Sticky header (scroll'da sabitlenme)
        ✓ Mega Menu (4 kolon) ve Normal Dropdown desteği
        ✓ Modern footer tasarımı
        ✓ Responsive (Mobil uyumlu)
        ✓ Düzenlenebilir alanlar
        ✓ Odoo Native Cart/Wishlist widget'ları ile tam uyumlu
        ✓ Smooth animasyonlar
        ✓ Erişilebilirlik (Accessibility) desteği
        
        ODOO NATIVE YAPILAR:
        -------------------
        - website_sale.header_cart_link (Sepet)
        - website_sale_wishlist.header_wishlist_link (Wishlist)
        - portal.user_dropdown (Kullanıcı menüsü)
        - website.submenu (Mega menü)
        
        KURULUM:
        --------
        1. Modülü yükleyin
        2. Website > Customize > Header bölümünden "Custom Header Polis" seçin
        3. Footer için "Custom Footer" seçin
        
        NOT: Modül aktifken sepet ve wishlist tam olarak çalışır.
    """,
    'author': 'Your Company',
    'website': 'https://www.yourcompany.com',
    'license': 'LGPL-3',
    'depends': [
        'website',
        'website_sale',
        'website_sale_wishlist',
    ],
    'data': [
        'views/header.xml',
        'views/header_simple.xml',
        'views/footer.xml',
    ],
    'assets': {
        'web.assets_frontend': [
            '/website_custom_templates/static/src/css/custom_header.scss',
            '/website_custom_templates/static/src/css/custom_footer.scss',
            '/website_custom_templates/static/src/js/sticky_header.js',
        ],
    },

    'installable': True,
    'application': False,
    'auto_install': False,
}
