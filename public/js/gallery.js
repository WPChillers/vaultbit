/**
 * Drivo Gallery
 *
 * Initializes all galleries on the page and connects them
 * to the lightbox when an image is clicked.
 */
(function () {

	/**
	 * Initialize all gallery instances on the page.
	 */
	function initGalleries() {
		// Initialize lightbox
		if (window.DrivoLightbox) {
			window.DrivoLightbox.init();
		}

		// Find all gallery instances
		var galleries = document.querySelectorAll('.drivo-gallery');

		galleries.forEach(function (gallery) {
			initGallery(gallery);
		});
	}

	/**
	 * Initialize a single gallery instance.
	 *
	 * Collects all images and sets up click handlers for lightbox.
	 *
	 * @param {HTMLElement} gallery The gallery container element.
	 */
	function initGallery(gallery) {
		var links = gallery.querySelectorAll('.drivo-gallery__link');
		var images = [];

		// Build image list for lightbox
		links.forEach(function (link) {
			images.push({
				src: link.getAttribute('href'),
				title: link.getAttribute('data-title') || '',
			});
		});

		// Attach click handler to each image
		links.forEach(function (link, index) {
			link.addEventListener('click', function (e) {
				e.preventDefault();

				if (window.DrivoLightbox) {
					window.DrivoLightbox.open(images, index);
				}
			});
		});
	}

	// Initialize on DOM ready
	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', initGalleries);
	} else {
		initGalleries();
	}

})();
