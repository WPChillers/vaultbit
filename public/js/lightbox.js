/**
 * VaultBit Lightbox
 *
 * A simple, dependency-free lightbox for the gallery.
 * Supports keyboard navigation and click-to-close.
 */
(function () {
	var __ = window.wp.i18n.__;

	// Lightbox state
	var currentIndex = 0;
	var currentImages = [];
	var lightboxEl = null;
	var imgEl = null;
	var captionEl = null;

	/**
	 * Create the lightbox DOM elements and append to body.
	 */
	function createLightbox() {
		lightboxEl = document.createElement('div');
		lightboxEl.className = 'vaultbit-lightbox';
		lightboxEl.innerHTML = [
			'<button class="vaultbit-lightbox__close" aria-label="' + __('Close', 'vaultbit-for-google-drive') + '">&times;</button>',
			'<button class="vaultbit-lightbox__prev" aria-label="' + __('Previous', 'vaultbit-for-google-drive') + '">&#8249;</button>',
			'<img class="vaultbit-lightbox__img" src="" alt="" />',
			'<button class="vaultbit-lightbox__next" aria-label="' + __('Next', 'vaultbit-for-google-drive') + '">&#8250;</button>',
			'<div class="vaultbit-lightbox__caption"></div>',
		].join('');

		document.body.appendChild(lightboxEl);

		imgEl = lightboxEl.querySelector('.vaultbit-lightbox__img');
		captionEl = lightboxEl.querySelector('.vaultbit-lightbox__caption');

		// Close on overlay click
		lightboxEl.addEventListener('click', function (e) {
			if (e.target === lightboxEl) {
				closeLightbox();
			}
		});

		// Close button
		lightboxEl.querySelector('.vaultbit-lightbox__close').addEventListener('click', closeLightbox);

		// Navigation buttons
		lightboxEl.querySelector('.vaultbit-lightbox__prev').addEventListener('click', showPrev);
		lightboxEl.querySelector('.vaultbit-lightbox__next').addEventListener('click', showNext);

		// Keyboard navigation
		document.addEventListener('keydown', function (e) {
			if (!lightboxEl.classList.contains('vaultbit-lightbox--active')) {
				return;
			}
			if (e.key === 'ArrowLeft') { showPrev(); }
			if (e.key === 'ArrowRight') { showNext(); }
			if (e.key === 'Escape') { closeLightbox(); }
		});
	}

	/**
	 * Open the lightbox with a specific image.
	 *
	 * @param {Array}  images List of image objects { src, title }.
	 * @param {number} index  Index of the image to show first.
	 */
	function openLightbox(images, index) {
		currentImages = images;
		currentIndex = index;

		showImage(currentIndex);

		lightboxEl.classList.add('vaultbit-lightbox--active');
		document.body.style.overflow = 'hidden';
	}

	/**
	 * Close the lightbox.
	 */
	function closeLightbox() {
		lightboxEl.classList.remove('vaultbit-lightbox--active');
		document.body.style.overflow = '';
	}

	/**
	 * Show a specific image by index.
	 *
	 * @param {number} index
	 */
	function showImage(index) {
		var image = currentImages[index];

		// Hide current image while new one loads
		imgEl.style.opacity = '0';
		imgEl.alt = '';

		// Create new image object to preload
		var newImg = new Image();

		newImg.onload = function () {
			imgEl.src = image.src;
			imgEl.alt = image.title;
			imgEl.style.opacity = '1';
			captionEl.textContent = image.title;
		};

		newImg.src = image.src;
	}


	/**
	 * Show the previous image.
	 */
	function showPrev() {
		currentIndex = (currentIndex - 1 + currentImages.length) % currentImages.length;
		showImage(currentIndex);
	}

	/**
	 * Show the next image.
	 */
	function showNext() {
		currentIndex = (currentIndex + 1) % currentImages.length;
		showImage(currentIndex);
	}

	// Expose to global scope so gallery.js can use it
	window.VaultBitLightbox = {
		init: createLightbox,
		open: openLightbox,
	};

})();
