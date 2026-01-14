# Website Custom Product Taktikol

Premium dynamic product snippet for Odoo 18 with modern UI design.

## Features

✨ **Dynamic Product Display**
- Filter by categories
- Multiple sorting options (newest, price, popular)
- Configurable product limit (4-24 products)

🎨 **Premium Design**
- Image hover transition (secondary image support)
- Sale and new product badges
- Star rating display
- Discount price with strikethrough
- Smooth animations and transitions

🛒 **E-commerce Integration**
- Native Odoo wishlist integration
- Native Odoo cart integration
- Quick view modal with product details
- Compare functionality

🎯 **Theme-Agnostic**
- Uses CSS variables for automatic theme adaptation
- Works with any Odoo theme
- No hardcoded colors

📱 **Fully Responsive**
- Desktop: 4 products per row
- Tablet: 3 products per row
- Mobile: 2 products per row

## Installation

1. Copy module to your Odoo addons directory:
   ```bash
   cp -r website_custom_product_taktikol /path/to/odoo/custom_addons/
   ```

2. Restart Odoo server and update apps list

3. Install the module from Apps menu

## Usage

1. Go to your website in edit mode
2. Click "Blocks" → Look for "Taktikol Product Showcase"
3. Drag and drop the snippet onto your page
4. Click on the snippet to customize:
   - Select categories
   - Choose sorting method
   - Set product limit
5. Save the page

## Development

### File Structure
```
website_custom_product_taktikol/
├── __init__.py
├── __manifest__.py
├── controllers/
│   ├── __init__.py
│   └── main.py                 # Product data endpoint
├── static/
│   └── src/
│       ├── js/
│       │   ├── snippet_frontend.js    # Frontend widget
│       │   └── snippet_options.js     # Editor options
│       ├── scss/
│       │   └── snippet_styles.scss    # Theme-aware styles
│       └── xml/
│           ├── product_cards.xml      # Product display template
│           └── quick_view_modal.xml   # Modal template
└── views/
    └── snippets/
        ├── snippet_template.xml       # Snippet definition
        └── snippet_options.xml        # Editor options
```

### Technical Details

**Backend**
- Controller: `/taktikol/get_products` (JSON endpoint)
- Multi-website support
- Advanced product serialization (discount, rating, stock)

**Frontend**
- Built on `publicWidget.Widget`
- Uses Odoo native RPC for cart/wishlist
- MutationObserver for option watching
- Bootstrap 5 modal support

**Styling**
- SCSS with CSS variables
- Uses `var(--primary)`, `var(--o-color-1)` etc.
- Automatic theme color adaptation

## License

LGPL-3

## Author

Taktikol Development

## Version

18.0.1.0.0
