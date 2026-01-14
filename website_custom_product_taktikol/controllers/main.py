# -*- coding: utf-8 -*-
from odoo import http
from odoo.http import request


class TaktikolProductController(http.Controller):
    """
    Controller for Taktikol Product Snippet
    Provides product data with advanced filtering and sorting
    """

    @http.route('/taktikol/get_products', auth='public', type='json', website=True)
    def get_products(self, category_ids=None, sort_by='newest', limit=12):
        """
        Fetch products for the dynamic snippet with filtering and sorting.
        
        Args:
            category_ids: List of category IDs to filter (or single ID)
            sort_by: Sorting option ('newest', 'price_low', 'price_high', 'popular')
            limit: Maximum number of products to return (default: 12)
            
        Returns:
            dict: {
                'products': List of product data,
                'categories': List of all public categories,
                'total_products': Total count
            }
        """
        ProductTemplate = request.env['product.template'].sudo()
        ProductPublicCategory = request.env['product.public.category'].sudo()
        
        # Build domain for product search
        domain = [('sale_ok', '=', True)]
        
        # Filter by website if multi-website is enabled
        current_website = request.website
        if current_website:
            domain.append(('website_id', 'in', [False, current_website.id]))
        
        # Try to get published products first
        published_count = ProductTemplate.search_count([('website_published', '=', True)])
        if published_count > 0:
            domain.append(('website_published', '=', True))
        
        # Apply category filter if provided
        if category_ids:
            # Handle both single ID and list of IDs
            if isinstance(category_ids, (int, str)):
                try:
                    category_ids = [int(category_ids)]
                except (ValueError, TypeError):
                    category_ids = []
            elif isinstance(category_ids, list):
                category_ids = [int(cid) for cid in category_ids if cid]
            
            if category_ids:
                domain.append(('public_categ_ids', 'in', category_ids))
        
        # Determine sorting order
        order = self._get_sort_order(sort_by)
        
        # Fetch products
        products = ProductTemplate.search(domain, limit=int(limit), order=order)
        
        # Serialize product data
        product_data = []
        for product in products:
            product_info = self._serialize_product(product)
            product_data.append(product_info)
        
        # Fetch all public categories for the editor dropdown
        categories = ProductPublicCategory.search([])
        category_data = [
            {
                'id': cat.id,
                'name': cat.name,
                'parent_id': cat.parent_id.id if cat.parent_id else False
            }
            for cat in categories
        ]
        
        return {
            'products': product_data,
            'categories': category_data,
            'total_products': len(product_data),
        }
    
    def _get_sort_order(self, sort_by):
        """Determine SQL order clause based on sort option"""
        order_map = {
            'newest': 'create_date DESC',
            'price_low': 'list_price ASC',
            'price_high': 'list_price DESC',
            'popular': 'sales_count DESC, id DESC',  # Fallback to ID if no sales_count
            'name': 'name ASC',
        }
        return order_map.get(sort_by, 'create_date DESC')
    
    def _serialize_product(self, product):
        """
        Serialize product data for frontend consumption
        
        Returns comprehensive product info including:
        - Basic info (id, name, url)
        - Pricing (current price, old price if discounted)
        - Images (primary and secondary for hover effect)
        - Rating (if available)
        - Badges (sale, new)
        - Stock status
        - Color variants
        """
        # Get product URL
        product_url = f'/shop/product/{product.id}'
        
        # Get primary image
        image_url = f'/web/image/product.template/{product.id}/image_1024' if product.image_1920 else '/web/static/img/placeholder.png'
        
        # Get secondary image for hover effect
        image_secondary_url = None
        if hasattr(product, 'product_template_image_ids') and product.product_template_image_ids:
            # Get second image from product images
            secondary_images = product.product_template_image_ids.filtered(lambda img: img.id != product.image_1920)
            if secondary_images:
                first_secondary = secondary_images[0]
                image_secondary_url = f'/web/image/product.image/{first_secondary.id}/image_1024'
        
        # Calculate discount and sale badge
        has_discount = False
        old_price = None
        discount_percentage = 0
        
        # Check if product has a discounted price (pricelist or sale)
        if hasattr(product, 'compare_list_price') and product.compare_list_price > product.list_price:
            has_discount = True
            old_price = product.compare_list_price
            if old_price > 0:
                discount_percentage = int(((old_price - product.list_price) / old_price) * 100)
        
        # Get rating if product.rating module is installed
        rating_avg = 0
        rating_count = 0
        if hasattr(product, 'rating_avg'):
            rating_avg = product.rating_avg or 0
            rating_count = product.rating_count or 0
        
        stock_info = None
        stock_qty = None
        if hasattr(product, 'virtual_available'):
            stock_qty = int(product.virtual_available)
            if product.virtual_available > 0:
                stock_info = 'in_stock'
            elif product.virtual_available == 0:
                stock_info = 'out_of_stock'
            else:
                stock_info = 'on_backorder'
        
        # Get primary category info
        category_name = None
        category_url = None
        if product.public_categ_ids:
            primary_category = product.public_categ_ids[0]
            category_name = primary_category.name
            category_url = f'/shop/category/{primary_category.id}'
        
        # Get color variants (for color swatch display)
        color_variants = []
        try:
            for ptal in product.attribute_line_ids:
                # Check if this is a color-type attribute
                if ptal.attribute_id.display_type == 'color':
                    for ptav in ptal.value_ids:
                        # Find the product.product variant with this attribute value
                        # Use default argument to capture ptav at iteration time (closure fix)
                        variant = product.product_variant_ids.filtered(
                            lambda v, ptav=ptav: ptav in v.product_template_attribute_value_ids.mapped('product_attribute_value_id')
                        )
                        variant_id = variant[0].id if variant else None
                        variant_image = None
                        
                        # Get variant-specific image - prioritize variant image
                        if variant and len(variant) > 0:
                            first_variant = variant[0]
                            if first_variant.image_variant_1920:
                                variant_image = f'/web/image/product.product/{first_variant.id}/image_512'
                            elif product.image_1920:
                                variant_image = f'/web/image/product.template/{product.id}/image_512'
                        elif product.image_1920:
                            variant_image = f'/web/image/product.template/{product.id}/image_512'
                        
                        color_variants.append({
                            'id': ptav.id,
                            'variant_id': variant_id,  # product.product ID
                            'name': ptav.name,
                            'html_color': ptav.html_color if hasattr(ptav, 'html_color') else None,
                            'image_url': variant_image
                        })
        except Exception as e:
            import logging
            logging.getLogger(__name__).warning(f'Color variants error: {e}')
            pass  # If attribute reading fails, just skip color variants
        
        # Get all public categories
        categories = [{'id': cat.id, 'name': cat.name} for cat in product.public_categ_ids]
        
        # Get first variant's product.product ID (needed for wishlist/compare)
        product_product_id = None
        if hasattr(product, 'product_variant_ids') and product.product_variant_ids:
            product_product_id = product.product_variant_ids[0].id
        else:
            product_product_id = product.id  # Fallback to template ID
        
        return {
            'id': product.id,
            'product_product_id': product_product_id,  # Variant ID for wishlist/compare
            'name': product.name,
            'url': product_url,
            'price': product.list_price,
            'old_price': old_price,
            'currency': request.env.company.currency_id.symbol,
            'image_url': image_url,
            'image_secondary_url': image_secondary_url,
            'has_discount': has_discount,
            'discount_percentage': discount_percentage,
            'rating_avg': rating_avg,
            'rating_count': rating_count,
            'stock_info': stock_info,
            'stock_qty': stock_qty,
            'categories': categories,
            'category_name': category_name,
            'category_url': category_url,
            'color_variants': color_variants,
            'type': product.type,
            'description_sale': product.description_sale or '',
        }

    @http.route('/shop/wishlist/remove/<int:product_id>', auth='public', type='json', website=True)
    def wishlist_remove(self, product_id, **kwargs):
        """
        Remove product from wishlist
        
        Args:
            product_id: Product variant ID to remove
            
        Returns:
            dict: Success status and remaining count
        """
        try:
            Wishlist = request.env['product.wishlist']
            partner = request.env.user.partner_id
            
            # Find wishlist item
            wish = Wishlist.sudo().search([
                ('partner_id', '=', partner.id),
                ('product_id', '=', product_id)
            ], limit=1)
            
            if wish:
                wish.unlink()
            
            # Return remaining count
            remaining_count = Wishlist.sudo().search_count([
                ('partner_id', '=', partner.id)
            ])
            
            return {
                'success': True,
                'count': remaining_count
            }
        except Exception as e:
            return {
                'success': False,
                'error': str(e)
            }

    @http.route('/shop/wishlist/count', auth='public', type='json', website=True)
    def wishlist_count(self, **kwargs):
        """
        Get current wishlist count for logged in user
        
        Returns:
            dict: Wishlist item count
        """
        try:
            Wishlist = request.env['product.wishlist']
            partner = request.env.user.partner_id
            
            count = Wishlist.sudo().search_count([
                ('partner_id', '=', partner.id)
            ])
            
            return {
                'success': True,
                'count': count
            }
        except Exception as e:
            return {
                'success': False,
                'count': 0,
                'error': str(e)
            }

