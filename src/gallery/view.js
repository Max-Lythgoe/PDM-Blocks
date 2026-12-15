/**
 * Lightweight lightbox functionality for gallery block
 */
import { setupLightboxA11y } from '../utils/lightbox-a11y';

document.addEventListener('DOMContentLoaded', function() {
	// Find all gallery lightbox triggers
	const triggers = document.querySelectorAll('.gallery-lightbox-trigger');
	
	if (triggers.length === 0) return;
	
	// Group triggers by gallery block
	const galleries = new Map();
	triggers.forEach(trigger => {
		const gallery = trigger.closest('.wp-block-pdm-gallery');
		if (!galleries.has(gallery)) {
			galleries.set(gallery, []);
		}
		galleries.get(gallery).push(trigger);
	});
	
	// Create lightbox overlay element (only once)
	const lightbox = document.createElement('div');
	lightbox.className = 'gallery-lightbox-overlay';
	lightbox.innerHTML = `
		<button class="gallery-lightbox-close" aria-label="Close lightbox">&times;</button>
		<button class="gallery-lightbox-arrow gallery-lightbox-prev" aria-label="Previous image">
			<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640"><path d="M439.1 297.4C451.6 309.9 451.6 330.2 439.1 342.7L279.1 502.7C266.6 515.2 246.3 515.2 233.8 502.7C221.3 490.2 221.3 469.9 233.8 457.4L371.2 320L233.9 182.6C221.4 170.1 221.4 149.8 233.9 137.3C246.4 124.8 266.7 124.8 279.2 137.3L439.2 297.3z"/></svg>
		</button>
		<button class="gallery-lightbox-arrow gallery-lightbox-next" aria-label="Next image">
			<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640"><path d="M439.1 297.4C451.6 309.9 451.6 330.2 439.1 342.7L279.1 502.7C266.6 515.2 246.3 515.2 233.8 502.7C221.3 490.2 221.3 469.9 233.8 457.4L371.2 320L233.9 182.6C221.4 170.1 221.4 149.8 233.9 137.3C246.4 124.8 266.7 124.8 279.2 137.3L439.2 297.3z"/></svg>
		</button>
		<div class="gallery-lightbox-content">
			<img src="" alt="" class="gallery-lightbox-image" />
		</div>
	`;
	document.body.appendChild(lightbox);
	
	const lightboxImage = lightbox.querySelector('.gallery-lightbox-image');
	const closeButton = lightbox.querySelector('.gallery-lightbox-close');
	const prevButton = lightbox.querySelector('.gallery-lightbox-prev');
	const nextButton = lightbox.querySelector('.gallery-lightbox-next');
	const a11y = setupLightboxA11y(lightbox, 'Image lightbox');
	
	let currentGallery = null;
	let currentIndex = 0;
	
	// View Transitions: the thumbnail morphs into the fullscreen image. Purely
	// decorative, so it degrades to a hard cut when unsupported or reduced motion.
	const supportsViewTransitions =
		typeof document.startViewTransition === 'function' &&
		! window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	
	/**
	 * Run a DOM update inside a view transition when possible. The update may be
	 * async: the browser waits for it before capturing the "new" snapshot.
	 *
	 * @param {Function} update  DOM update for the new state.
	 * @param {Function} cleanup Optional, runs once the transition has finished.
	 */
	function withViewTransition(update, cleanup) {
		if (!supportsViewTransitions) {
			update();
			if (cleanup) cleanup();
			return;
		}
		
		try {
			const transition = document.startViewTransition(update);
			// `finished` rejects when a transition is skipped or interrupted.
			const done = transition.finished.catch(() => {});
			if (cleanup) done.then(cleanup);
		} catch (e) {
			update();
			if (cleanup) cleanup();
		}
	}
	
	/**
	 * Only one element may own a view-transition-name at a time, so drop any
	 * leftover name before starting a new transition.
	 */
	function clearSourceName() {
		document.querySelectorAll('.is-lightbox-source').forEach(el => {
			el.classList.remove('is-lightbox-source');
		});
	}
	
	/**
	 * Resolve once the lightbox image can be painted, capped so navigation never
	 * hangs on a slow download.
	 *
	 * @param {number} timeout Maximum wait in milliseconds.
	 * @return {Promise} Resolves when the image is decodable or the wait expires.
	 */
	function waitForImage(timeout = 500) {
		if (!lightboxImage.decode) return Promise.resolve();
		
		return Promise.race([
			lightboxImage.decode().catch(() => {}),
			new Promise(resolve => setTimeout(resolve, timeout)),
		]);
	}
	
	// Keep the page from shifting when the scrollbar disappears.
	function lockScroll() {
		const gap = window.innerWidth - document.documentElement.clientWidth;
		document.body.style.overflow = 'hidden';
		if (gap > 0) {
			document.body.style.paddingRight = gap + 'px';
		}
	}
	
	function unlockScroll() {
		document.body.style.overflow = '';
		document.body.style.paddingRight = '';
	}
	
	// Open lightbox
	function openLightbox(gallery, index, trigger) {
		currentGallery = gallery;
		currentIndex = index;
		
		const thumbnail = trigger ? trigger.querySelector('img') : null;
		
		const update = async () => {
			if (thumbnail) {
				thumbnail.classList.remove('is-lightbox-source');
			}
			showImage();
			// The lightbox image takes over the transition name the thumbnail had.
			lightboxImage.classList.add('is-lightbox-target');
			lightbox.classList.add('active');
			lockScroll();
			updateArrowsVisibility();
			// Force a style flush: focus() is ignored while the dialog is still
			// computed as visibility:hidden.
			lightbox.getBoundingClientRect();
			a11y.onOpen(trigger);
			await waitForImage();
		};
		
		if (supportsViewTransitions && thumbnail) {
			clearSourceName();
			thumbnail.classList.add('is-lightbox-source');
			withViewTransition(update);
		} else {
			update();
		}
	}
	
	// Show current image
	function showImage() {
		if (!currentGallery) return;
		
		const images = galleries.get(currentGallery);
		if (!images || !images[currentIndex]) return;
		
		const trigger = images[currentIndex];
		const imageUrl = trigger.getAttribute('data-lightbox-url');
		const img = trigger.querySelector('img');
		const imageAlt = img ? img.getAttribute('alt') : '';
		
		lightboxImage.src = imageUrl;
		lightboxImage.alt = imageAlt || '';
	}
	
	// Update arrows visibility
	function updateArrowsVisibility() {
		if (!currentGallery) return;
		
		const images = galleries.get(currentGallery);
		if (!images) return;
		
		prevButton.style.display = currentIndex > 0 ? 'flex' : 'none';
		nextButton.style.display = currentIndex < images.length - 1 ? 'flex' : 'none';
	}
	
	// Navigate to previous image
	function prevImage() {
		if (currentIndex > 0) {
			currentIndex--;
			renderImage();
		}
	}
	
	// Navigate to next image
	function nextImage() {
		if (!currentGallery) return;
		
		const images = galleries.get(currentGallery);
		if (images && currentIndex < images.length - 1) {
			currentIndex++;
			renderImage();
		}
	}
	
	/**
	 * Swap the displayed image. While the lightbox image owns a transition name
	 * the browser morphs the old picture into the new one.
	 */
	function renderImage() {
		const update = async () => {
			showImage();
			await waitForImage();
		};
		
		if (supportsViewTransitions && lightboxImage.classList.contains('is-lightbox-target')) {
			withViewTransition(update);
		} else {
			update();
		}
		
		updateArrowsVisibility();
	}
	
	// Close lightbox
	function closeLightbox() {
		const images = currentGallery ? galleries.get(currentGallery) : null;
		const trigger = images ? images[currentIndex] : null;
		const thumbnail = trigger ? trigger.querySelector('img') : null;
		
		const update = () => {
			lightbox.classList.remove('active');
			lightboxImage.classList.remove('is-lightbox-target');
			
			// Hand the name back so the image morphs into its thumbnail again.
			if (thumbnail) {
				thumbnail.classList.add('is-lightbox-source');
			}
			
			unlockScroll();
		};
		
		const cleanup = () => {
			if (thumbnail) {
				thumbnail.classList.remove('is-lightbox-source');
			}
		};
		
		if (supportsViewTransitions && thumbnail) {
			withViewTransition(update, cleanup);
		} else {
			update();
			cleanup();
		}
		
		a11y.onClose();
		
		// Clear image after animation
		setTimeout(() => {
			if (lightbox.classList.contains('active')) return;
			lightboxImage.src = '';
			currentGallery = null;
			currentIndex = 0;
		}, 320);
	}
	
	// Add click handlers to all triggers
	triggers.forEach(trigger => {
		trigger.addEventListener('click', function(e) {
			e.preventDefault();
			const gallery = this.closest('.wp-block-pdm-gallery');
			const index = parseInt(this.getAttribute('data-lightbox-index'), 10);
			openLightbox(gallery, index, this);
		});
	});
	
	// Close button click
	closeButton.addEventListener('click', closeLightbox);
	
	// Arrow button clicks
	prevButton.addEventListener('click', prevImage);
	nextButton.addEventListener('click', nextImage);
	
	// Close on overlay click (not on image)
	lightbox.addEventListener('click', function(e) {
		if (e.target === lightbox || e.target.classList.contains('gallery-lightbox-content')) {
			closeLightbox();
		}
	});
	
	// Keyboard navigation
	document.addEventListener('keydown', function(e) {
		if (lightbox.classList.contains('active')) {
			switch(e.key) {
				case 'Escape':
					closeLightbox();
					break;
				case 'ArrowLeft':
					prevImage();
					break;
				case 'ArrowRight':
					nextImage();
					break;
			}
		}
	});
});
