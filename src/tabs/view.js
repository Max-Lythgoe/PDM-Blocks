/**
 * WordPress dependencies
 */
import {
	store,
	getContext,
	getElement,
	withSyncEvent,
} from '@wordpress/interactivity';

// Constants for store name and default values
const STORE_NAME = 'pdm-tabs';

/**
 * Helper function to apply CSS string to an element
 *
 * @param {HTMLElement} element   - The element to apply styles to
 * @param {string}      cssString - CSS string like "border: 1px solid red; border-radius: 4px;"
 */
const applyCSSString = ( element, cssString ) => {
	if ( ! element || ! cssString ) {
		return;
	}

	// Store existing non-border styles
	const existingStyles = element.style.cssText;

	// Apply the CSS string
	element.style.cssText = existingStyles + cssString;
};

/**
 * Helper function to remove specific styles using the same CSS string
 *
 * @param {HTMLElement} element   - The element to remove styles from
 * @param {string}      cssString - CSS string to parse and remove properties from
 */
const removeCSSString = ( element, cssString ) => {
	if ( ! element || ! cssString ) {
		return;
	}

	// Parse the CSS string to get property names and reset them
	cssString.split( ';' ).forEach( ( rule ) => {
		const [ property ] = rule.split( ':' ).map( ( s ) => s.trim() );
		if ( property ) {
			// Convert kebab-case to camelCase for JS
			const camelProperty = property.replace(
				/-([a-z])/g,
				( match, letter ) => letter.toUpperCase()
			);
			element.style[ camelProperty ] = '';
		}
	} );
};

/**
 * Find the index of the tab matching the current URL hash, if any.
 *
 * @param {Array} tabs Tabs from the block context.
 * @return {number} Matching tab index, or -1 when the hash matches no anchored tab.
 */
const findTabIndexFromHash = ( tabs ) => {
	if ( typeof window === 'undefined' ) {
		return -1;
	}

	const rawHash = window.location.hash.replace( /^#/, '' );
	if ( ! rawHash ) {
		return -1;
	}

	let hash = rawHash;
	try {
		hash = decodeURIComponent( rawHash );
	} catch ( error ) {
		// Keep the raw hash if it is not valid URI encoding.
	}

	return tabs.findIndex( ( tab ) => tab.anchor && tab.anchor === hash );
};

const { state } = store( STORE_NAME, {
	state: {
		/**
		 * Returns the index of the active tab.
		 *
		 * @type {number|null}
		 */
		get activeTabIndex() {
			const { attributes } = getElement();
			const elementId = attributes?.id || null;
			if ( ! elementId ) {
				return null;
			}
			const { tabs } = getContext();
			const tabIndex = tabs.findIndex(
				( tab ) =>
					tab.id === elementId ||
					tab.buttonId === elementId ||
					tab.panelId === elementId
			);
			return tabIndex >= 0 ? tabIndex : null;
		},

		/**
		 * Checks if the current tab (from context) is active.
		 *
		 * @type {boolean}
		 */
		get isActive() {
			const { activeTab } = getContext();
			const tabIndex = state.activeTabIndex;
			return activeTab === tabIndex;
		},

		/**
		 * The value of the tabindex attribute.
		 *
		 * @type {false|string}
		 */
		get tabIndex() {
			// Roving tabindex: only the active tab is in the tab order.
			return state.isActive ? 0 : -1;
		},
	},
	actions: {
		/**
		 * Handle keyboard navigation on a tab.
		 *
		 * @param {KeyboardEvent} event
		 */
		handleOnKeyDown: withSyncEvent( ( event ) => {
			const tabIndex = state.activeTabIndex;
			if ( tabIndex === null ) {
				return;
			}

			const context = getContext();
			const { tabs } = context;
			let newIndex = tabIndex;

			switch ( event.key ) {
				case 'Enter':
				case ' ':
					context.activeTab = tabIndex;
					break;

				case 'ArrowRight':
					newIndex = ( tabIndex + 1 ) % tabs.length;
					context.activeTab = newIndex;
					break;

				case 'ArrowLeft':
					newIndex = ( tabIndex - 1 + tabs.length ) % tabs.length;
					context.activeTab = newIndex;
					break;

				default:
					return;
			}

			// After updating activeTab, move keyboard focus to the new button.
			/* eslint-env browser */
			requestAnimationFrame( () => {
				const newBtn = document.getElementById( tabs[ newIndex ].buttonId );
				newBtn?.focus();
			} );
		} ),

		/**
		 * Sets the active tab to the current tab's ID.
		 *
		 * @return {void}
		 */
		setActiveTab: () => {
			const context = getContext();
			const tabIndex = state.activeTabIndex;
			if ( tabIndex !== null ) {
				context.activeTab = state.activeTabIndex;
			}
		},

		/**
		 * Opens the tab whose anchor matches the URL hash.
		 * Runs on `hashchange` so in-page links like `#tab-1` work.
		 *
		 * @return {void}
		 */
		setActiveTabFromHash: () => {
			const context = getContext();
			const tabIndex = findTabIndexFromHash( context.tabs );
			if ( tabIndex >= 0 ) {
				context.activeTab = tabIndex;
			}
		},
	},
	callbacks: {
		/**
		 * Initializes the tabs. A matching URL hash wins over the default tab.
		 *
		 * @return {void}
		 */
		initTabs() {
			const context = getContext();
			const hashTabIndex = findTabIndexFromHash( context.tabs );
			const tabIndex =
				hashTabIndex >= 0
					? hashTabIndex
					: context.tabs.findIndex(
							( t ) => t.id === context.activeId
					  );
			if ( tabIndex >= 0 ) {
				context.activeTab = tabIndex;
			}
		},

		/**
		 * Updates tab border styles based on active state and borderOnActive setting
		 * This callback runs whenever the activeTab changes
		 *
		 * @return {void}
		 */
		updateTabBorders() {
			const context = getContext();
			const { tabs, activeTab, tabButtonBorderStyles, borderOnActive } =
				context;

			// If borderOnActive is disabled, borders are already applied via inline styles
			// So we don't need to do anything - just return early
			if ( ! borderOnActive ) {
				return;
			}

			// Only apply dynamic borders if borderOnActive is enabled and we have styles
			if ( ! tabButtonBorderStyles ) {
				return;
			}

			// Apply styles to all tabs
			tabs.forEach( ( tab, index ) => {
				const tabElement = document.getElementById( tab.buttonId );
				if ( ! tabElement ) {
					return;
				}

				if ( index === activeTab ) {
					// Apply border styles to active tab
					applyCSSString( tabElement, tabButtonBorderStyles );
				} else {
					// Remove border styles from inactive tabs
					removeCSSString( tabElement, tabButtonBorderStyles );
				}
			} );
		},
	},
} );