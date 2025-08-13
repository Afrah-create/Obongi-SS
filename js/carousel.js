console.log('Carousel script loaded');

// Carousel functionality for hero section
function initCarousel() {
    console.log('Initializing carousel...');
    const carousel = document.querySelector('.carousel-container');
    if (!carousel) return;

    const slides = Array.from(document.querySelectorAll('.carousel-slide'));
    const indicators = document.querySelectorAll('.indicator');
    const prevBtn = document.querySelector('.carousel-control.prev');
    const nextBtn = document.querySelector('.carousel-control.next');
    
    let currentSlide = 0;
    let isAnimating = false;
    let slideInterval;
    const slideDuration = 5000; // 5 seconds
    const transitionSpeed = 800; // Should match CSS transition duration

    // Initialize slides
    function initializeSlides() {
        slides.forEach((slide, index) => {
            if (index === 0) {
                slide.classList.add('active');
            } else {
                slide.classList.add('next');
            }
        });
        if (indicators.length > 0) indicators[0].classList.add('active');
    }

    // Function to show a specific slide with animation
    function showSlide(index) {
        if (isAnimating) return;
        isAnimating = true;
        
        const prevIndex = currentSlide;
        
        // Update current slide index with bounds checking
        if (index >= slides.length) {
            currentSlide = 0;
        } else if (index < 0) {
            currentSlide = slides.length - 1;
        } else {
            currentSlide = index;
        }
        
        // Skip if already on this slide
        if (prevIndex === currentSlide) {
            isAnimating = false;
            return;
        }
        
        // Get the current and next slide elements
        const currentSlideEl = slides[prevIndex];
        const nextSlideEl = slides[currentSlide];
        
        // Set up the animation
        currentSlideEl.classList.remove('active');
        currentSlideEl.classList.add('prev');
        
        nextSlideEl.classList.remove('next');
        nextSlideEl.classList.add('active');
        
        // Update indicators
        indicators.forEach((indicator, i) => {
            indicator.classList.toggle('active', i === currentSlide);
        });
        
        // Reset classes after animation
        setTimeout(() => {
            currentSlideEl.classList.remove('prev');
            currentSlideEl.classList.add('next');
            isAnimating = false;
        }, transitionSpeed);
    }

    // Function to go to next slide
    function nextSlide() {
        showSlide(currentSlide + 1);
    }

    // Function to start auto-sliding
    function startAutoSlide() {
        stopAutoSlide(); // Clear any existing interval
        slideInterval = setInterval(nextSlide, slideDuration);
    }

    // Function to stop auto-sliding
    function stopAutoSlide() {
        if (slideInterval) {
            clearInterval(slideInterval);
        }
    }

    // Only initialize if we have slides
    if (slides.length === 0) return;

    // Event listeners for navigation buttons
    if (nextBtn) {
        nextBtn.addEventListener('click', () => {
            nextSlide();
            startAutoSlide(); // Reset the auto-slide timer after manual navigation
        });
    }

    if (prevBtn) {
        prevBtn.addEventListener('click', () => {
            showSlide(currentSlide - 1);
            startAutoSlide(); // Reset the auto-slide timer after manual navigation
        });
    }

    // Event listeners for indicators
    indicators.forEach((indicator, index) => {
        indicator.addEventListener('click', () => {
            showSlide(index);
            startAutoSlide(); // Reset the auto-slide timer after manual navigation
        });
    });

    // Pause auto-slide on hover
    carousel.addEventListener('mouseenter', stopAutoSlide);
    carousel.addEventListener('mouseleave', startAutoSlide);

    // Initialize the carousel
    initializeSlides();
    
    // Start auto-sliding
    startAutoSlide();
}

// Initialize carousel only on home page when DOM is loaded
if (window.location.pathname.endsWith('index.html') || window.location.pathname.endsWith('/')) {
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initCarousel);
    } else {
        initCarousel();
    }
}
