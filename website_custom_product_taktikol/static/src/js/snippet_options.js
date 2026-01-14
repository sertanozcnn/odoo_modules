/** @odoo-module **/

import options from '@web_editor/js/editor/snippets.options';
import { rpc } from "@web/core/network/rpc";

/**
 * Taktikol Product Snippet Editor Options
 * 
 * Handles snippet customization from the website editor panel:
 * - Category selection (multi-select)
 * - Sorting options
 * - Product limit
 * - Display mode
 */
options.registry.TaktikolProductOptions = options.Class.extend({
    
    /**
     * Initialize - Load categories for dropdown
     */
    async start() {
        // Super call first
        const def = await this._super(...arguments);
        
        // Load categories immediately
        await this._loadCategories();
        
        return def;
    },

    /**
     * Load available categories from backend
     */
    async _loadCategories() {
        try {
            const result = await rpc('/taktikol/get_products', {
                category_ids: null,
                sort_by: 'newest',
                limit: 1, // We only need categories
            });

            if (result && result.categories) {
                this.categories = result.categories;
                this._populateCategoryDropdown();
            }
        } catch (error) {
            console.error('Error loading categories:', error);
        }
    },

    /**
     * Populate category dropdown dynamically
     */
    _populateCategoryDropdown() {
        if (!this.categories || this.categories.length === 0) return;

        // Find the category select widget
        // Use a more specific selector
        const $categorySelect = this.$el.find('we-select[data-name="category_opt"]');
        
        if (!$categorySelect.length) {
            console.warn('Category select widget not found!');
            return;
        }

        // Clear existing custom options (keep the first 'All' option)
        // Note: Odoo sometimes wraps we-button in other elements, so we target carefully
        $categorySelect.find('we-button:not([data-select-data-attribute=""])').remove();

        // Add category options
        // We create a document fragment for better performance
        const fragment = document.createDocumentFragment();
        
        this.categories.forEach(category => {
            const button = document.createElement('we-button');
            button.dataset.selectDataAttribute = category.id;
            button.title = category.name;
            button.textContent = category.name;
            fragment.appendChild(button);
        });
        
        $categorySelect[0].appendChild(fragment);
    },

    /**
     * Compute current widget state for displaying in editor
     */
    async _computeWidgetState(methodName, params) {
        if (methodName === 'selectCategory') {
            return this.$target.attr('data-category-ids') || '';
        }
        if (methodName === 'selectSortBy') {
            return this.$target.attr('data-sort-by') || 'newest';
        }
        if (methodName === 'selectLimit') {
            return this.$target.attr('data-limit') || '12';
        }
        if (methodName === 'selectDisplayMode') {
            return this.$target.attr('data-display-mode') || 'grid';
        }
        return this._super(...arguments);
    },

    /**
     * Category selection handler
     */
    selectCategory(previewMode, widgetValue, params) {
        this.$target.attr('data-category-ids', widgetValue || '');
        this._triggerProductReload();
    },

    /**
     * Sort by selection handler
     */
    selectSortBy(previewMode, widgetValue, params) {
        this.$target.attr('data-sort-by', widgetValue);
        this._triggerProductReload();
    },

    /**
     * Product limit selection handler
     */
    selectLimit(previewMode, widgetValue, params) {
        // Enforce integer
        const limit = parseInt(widgetValue) || 12;
        this.$target.attr('data-limit', limit);
        this._triggerProductReload();
    },

    /**
     * Display mode selection handler
     */
    selectDisplayMode(previewMode, widgetValue, params) {
        this.$target.attr('data-display-mode', widgetValue);
        this._triggerProductReload();
    },

    /**
     * Trigger product reload in frontend widget
     */
    _triggerProductReload() {
        // The data attribute change will be detected by MutationObserver
        this.$target.trigger('taktikol:options-changed');
    },
});

export default options.registry.TaktikolProductOptions;
