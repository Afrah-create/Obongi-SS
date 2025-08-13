// Gallery JavaScript Functionality

document.addEventListener('DOMContentLoaded', function() {
    // Elements
    const uploadBox = document.getElementById('uploadBox');
    const fileInput = document.getElementById('fileInput');
    const browseBtn = document.querySelector('.browse-btn');
    const uploadBtn = document.getElementById('uploadBtn');
    const galleryGrid = document.getElementById('galleryGrid');
    const filterBtns = document.querySelectorAll('.filter-btn');
    const modal = document.getElementById('imageModal');
    const modalImage = document.getElementById('modalImage');
    const modalTitle = document.getElementById('modalTitle');
    const modalDescription = document.getElementById('modalDescription');
    const closeModal = document.querySelector('.close-modal');

    // Upload functionality
    let selectedFiles = [];
    let uploadPreview = null;

    // File input change handler
    fileInput.addEventListener('change', handleFileSelect);
    browseBtn.addEventListener('click', () => fileInput.click());
    uploadBtn.addEventListener('click', handleUpload);

    // Drag and drop functionality
    uploadBox.addEventListener('dragover', handleDragOver);
    uploadBox.addEventListener('dragleave', handleDragLeave);
    uploadBox.addEventListener('drop', handleDrop);
    uploadBox.addEventListener('click', () => fileInput.click());

    function handleDragOver(e) {
        e.preventDefault();
        uploadBox.classList.add('dragover');
    }

    function handleDragLeave(e) {
        e.preventDefault();
        uploadBox.classList.remove('dragover');
    }

    function handleDrop(e) {
        e.preventDefault();
        uploadBox.classList.remove('dragover');
        const files = Array.from(e.dataTransfer.files);
        const imageFiles = files.filter(file => file.type.startsWith('image/'));
        
        if (imageFiles.length > 0) {
            selectedFiles = [...selectedFiles, ...imageFiles];
            updateUploadPreview();
        }
    }

    function handleFileSelect(e) {
        const files = Array.from(e.target.files);
        selectedFiles = [...selectedFiles, ...files];
        updateUploadPreview();
    }

    function updateUploadPreview() {
        if (!uploadPreview) {
            uploadPreview = document.createElement('div');
            uploadPreview.className = 'upload-preview';
            uploadBox.parentNode.insertBefore(uploadPreview, uploadBox.nextSibling);
        }

        uploadPreview.innerHTML = '';
        
        selectedFiles.forEach((file, index) => {
            const previewItem = document.createElement('div');
            previewItem.className = 'preview-item';
            
            const img = document.createElement('img');
            img.src = URL.createObjectURL(file);
            img.alt = file.name;
            
            const removeBtn = document.createElement('button');
            removeBtn.className = 'preview-remove';
            removeBtn.innerHTML = '×';
            removeBtn.onclick = (e) => {
                e.stopPropagation();
                selectedFiles.splice(index, 1);
                updateUploadPreview();
            };
            
            previewItem.appendChild(img);
            previewItem.appendChild(removeBtn);
            uploadPreview.appendChild(previewItem);
        });

        // Update upload button state
        uploadBtn.disabled = selectedFiles.length === 0;
        
        // Update upload box text
        if (selectedFiles.length > 0) {
            uploadBox.querySelector('h3').textContent = `${selectedFiles.length} file(s) selected`;
            uploadBox.querySelector('p').innerHTML = 'or <span class="browse-btn">browse for more</span>';
        }
    }

    function handleUpload() {
        const title = document.getElementById('imageTitle').value.trim();
        const description = document.getElementById('imageDescription').value.trim();
        const category = document.getElementById('imageCategory').value;

        if (selectedFiles.length === 0) {
            showMessage('Please select at least one image to upload.', 'error');
            return;
        }

        if (!title) {
            showMessage('Please enter a title for your images.', 'error');
            return;
        }

        const formData = new FormData();
        formData.append('title', title);
        formData.append('description', description);
        formData.append('category', category);
        selectedFiles.forEach(file => {
            formData.append('images[]', file, file.name);
        });

        uploadBtn.disabled = true;
        uploadBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Uploading...';

        fetch('upload.php', {
            method: 'POST',
            body: formData
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                showMessage(data.message, 'success');
                
                // Add new images to the gallery
                if (data.data) {
                    data.data.forEach(fileData => {
                        const galleryItem = createGalleryItemFromServer(fileData);
                        galleryGrid.prepend(galleryItem); // Add to the top
                    });
                }

                // Reset form
                selectedFiles = [];
                document.getElementById('imageTitle').value = '';
                document.getElementById('imageDescription').value = '';
                document.getElementById('imageCategory').value = 'events';
                
                if (uploadPreview) {
                    uploadPreview.remove();
                    uploadPreview = null;
                }

                uploadBox.querySelector('h3').textContent = 'Drop your images here';
                uploadBox.querySelector('p').innerHTML = 'or <span class="browse-btn">browse files</span>';
                
                // Scroll to gallery
                document.querySelector('.gallery-section').scrollIntoView({ 
                    behavior: 'smooth' 
                });

            } else {
                showMessage(data.message || 'An error occurred during upload.', 'error');
            }
        })
        .catch(error => {
            console.error('Upload error:', error);
            showMessage('An unexpected error occurred. Please check the console.', 'error');
        })
        .finally(() => {
            uploadBtn.disabled = false;
            uploadBtn.innerHTML = '<i class="fas fa-upload"></i> Upload Images';
        });
    }

    function createGalleryItemFromServer(fileData) {
        const galleryItem = document.createElement('div');
        galleryItem.className = 'gallery-item';
        galleryItem.setAttribute('data-category', fileData.category);
        
        const img = document.createElement('img');
        img.src = fileData.thumbnail_path || fileData.file_path; // Use thumbnail if available
        img.alt = fileData.title;
        
        const overlay = document.createElement('div');
        overlay.className = 'gallery-overlay';
        
        const itemTitle = document.createElement('h4');
        itemTitle.textContent = fileData.title;
        
        const itemDescription = document.createElement('p');
        itemDescription.textContent = fileData.description || 'User uploaded image';
        
        overlay.appendChild(itemTitle);
        overlay.appendChild(itemDescription);
        
        galleryItem.appendChild(img);
        galleryItem.appendChild(overlay);
        
        // Add click handler for modal
        galleryItem.addEventListener('click', () => {
            openModal(fileData.file_path, fileData.title, fileData.description || 'User uploaded image');
        });
        
        return galleryItem;
    }

    function showMessage(text, type) {
        // Remove existing messages
        const existingMessages = document.querySelectorAll('.message');
        existingMessages.forEach(msg => msg.remove());
        
        const message = document.createElement('div');
        message.className = `message ${type}`;
        message.textContent = text;
        
        const uploadContainer = document.querySelector('.upload-container');
        uploadContainer.parentNode.insertBefore(message, uploadContainer);
        
        // Auto remove after 5 seconds
        setTimeout(() => {
            message.remove();
        }, 5000);
    }

    // Gallery filtering
    filterBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            // Update active button
            filterBtns.forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            
            const filter = this.getAttribute('data-filter');
            const galleryItems = document.querySelectorAll('.gallery-item');
            
            galleryItems.forEach(item => {
                if (filter === 'all' || item.getAttribute('data-category') === filter) {
                    item.style.display = 'block';
                    item.style.animation = 'fadeIn 0.5s ease';
                } else {
                    item.style.display = 'none';
                }
            });
        });
    });

    // Modal functionality
    function openModal(src, title, description) {
        modalImage.src = src;
        modalTitle.textContent = title;
        modalDescription.textContent = description;
        modal.style.display = 'block';
        document.body.style.overflow = 'hidden';
    }

    function closeModalFunc() {
        modal.style.display = 'none';
        document.body.style.overflow = 'auto';
    }

    // Modal event listeners
    closeModal.addEventListener('click', closeModalFunc);
    modal.addEventListener('click', function(e) {
        if (e.target === modal) {
            closeModalFunc();
        }
    });

    // Keyboard navigation
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && modal.style.display === 'block') {
            closeModalFunc();
        }
    });

    // Add click handlers to existing gallery items
    const existingGalleryItems = document.querySelectorAll('.gallery-item');
    existingGalleryItems.forEach(item => {
        item.addEventListener('click', function() {
            const img = this.querySelector('img');
            const title = this.querySelector('h4').textContent;
            const description = this.querySelector('p').textContent;
            openModal(img.src, title, description);
        });
    });

    // Add fade-in animation CSS
    const style = document.createElement('style');
    style.textContent = `
        @keyframes fadeIn {
            from { opacity: 0; transform: translateY(20px); }
            to { opacity: 1; transform: translateY(0); }
        }
    `;
    document.head.appendChild(style);

    // Hamburger menu functionality (if not already included)
    const hamburger = document.getElementById('hamburger');
    const navMenu = document.getElementById('nav-menu');
    
    if (hamburger && navMenu) {
        hamburger.addEventListener('click', function() {
            hamburger.classList.toggle('active');
            navMenu.classList.toggle('active');
        });

        // Close menu when clicking on a link
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', () => {
                hamburger.classList.remove('active');
                navMenu.classList.remove('active');
            });
        });
    }

    // Smooth scrolling for internal links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });

    // Lazy loading for images (performance optimization)
    const images = document.querySelectorAll('.gallery-item img');
    const imageObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const img = entry.target;
                img.style.opacity = '0';
                img.style.transition = 'opacity 0.3s ease';
                img.onload = () => {
                    img.style.opacity = '1';
                };
                observer.unobserve(img);
            }
        });
    });

    images.forEach(img => imageObserver.observe(img));
});
