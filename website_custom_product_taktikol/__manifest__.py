{
    'name': "Website Product Taktikol Snippet",
    'version': '18.0.1.0.0',
    'author': "Taktikol Development",
    'category': 'Website',
    'license': 'LGPL-3',
    'summary': """
        Premium dynamic product snippet with advanced filtering and modern UI.
        Inspired by Prime Electronics theme with theme-agnostic design.
    """,
    'description': """
        Website Custom Product Snippet - Taktikol Edition
        ==================================================
        
        Features:
        ---------
        * Dynamic product filtering by category
        * Multiple sorting options (newest, price, popular)
        * Configurable product limit
        * Premium hover effects and animations
        * Image transition on hover (secondary image)
        * Wishlist integration (native Odoo hooks)
        * Add to cart functionality (native Odoo)
        * Quick view modal
        * Sale badges and rating display
        * Theme-agnostic design using CSS variables
        * Fully responsive (desktop, tablet, mobile)
        * Multi-website support
        
        Does NOT affect /shop page - works as standalone snippet only.
    """,
    'depends': [
        'base',
        'website',
        'website_sale',
        'product',
    ],
    'data': [
        'views/snippets/snippet_template.xml',
        'views/snippets/snippet_options.xml',
    ],
    'assets': {
        'web.assets_frontend': [
            '/website_custom_product_taktikol/static/src/scss/snippet_styles.scss',
            '/website_custom_product_taktikol/static/src/xml/product_cards.xml',
            '/website_custom_product_taktikol/static/src/xml/quick_view_modal.xml',
            '/website_custom_product_taktikol/static/src/js/snippet_frontend.js',
        ],
        'web.assets_wysiwyg': [
            '/website_custom_product_taktikol/static/src/js/snippet_options.js',
        ],
    },
    'images': [
        'static/description/icon.png',
    ],
    'installable': True,
    'application': False,
    'auto_install': False,
}
