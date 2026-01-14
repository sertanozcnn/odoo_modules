# -*- coding: utf-8 -*-

from odoo import http
from odoo.http import request


class WebsiteCustomTemplates(http.Controller):
    """Custom Header ve Footer için Controller"""
    
    @http.route('/shop/cart/update', type='json', auth='public', website=True)
    def update_cart(self, product_id, add_qty=1, set_qty=0, **kwargs):
        """
        Sepet güncelleme - Odoo native cart widget'ı ile uyumlu
        Bu method Odoo'nun website_sale modülünün cart widget'ı ile çalışır
        """
        # Odoo'nun native cart update method'unu çağır
        return request.website.sale_get_order()._cart_update(
            product_id=int(product_id),
            add_qty=float(add_qty),
            set_qty=float(set_qty),
            **kwargs
        )
