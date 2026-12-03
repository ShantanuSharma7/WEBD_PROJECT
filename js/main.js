/* ==========================================================================
   LearnSphere — Main JavaScript Controller (Pure Vanilla JS)
   Handles:
   1. Persistent Light / Dark theme toggle
   2. Responsive mobile navigation menu
   3. localStorage state management (subscription, enrolled courses, notes)
   4. Page-specific interactive behaviors (Home, Courses, Pricing, Dashboard, Contact)
   ========================================================================== */

(function () {
  "use strict";

  const STORAGE_KEYS = {
    THEME: "learnsphere_theme",
    ENROLLED: "learnsphere_enrolled_courses",
    PLAN: "learnsphere_active_plan",
    PROGRESS: "learnsphere_module_progress",
    NOTES: "learnsphere_study_notes"
  };

  /* ------------------------------------------------------------------------
     Helper Utilities for localStorage & UI Feedback
     ------------------------------------------------------------------------ */
  function readStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (err) {
      return fallback;
    }
  }

  function writeStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (err) {
      // Ignore storage quota errors gracefully
    }
  }

  function escapeHTML(str) {
    const div = document.createElement("div");
    div.textContent = String(str);
    return div.innerHTML;
  }

  function showToast(message) {
    let toast = document.getElementById("app-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "app-toast";
      toast.className = "toast";
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toast._timer);
    toast._timer = setTimeout(function () {
      toast.classList.remove("show");
    }, 2800);
  }

  /* ------------------------------------------------------------------------
     1. Global Header Controls (Theme Toggle & Mobile Navigation)
     ------------------------------------------------------------------------ */
  function initTheme() {
    const savedTheme = localStorage.getItem(STORAGE_KEYS.THEME);
    const themeBtn = document.getElementById("theme-toggle-btn");

    if (savedTheme === "dark") {
      document.body.classList.add("dark-theme");
    }

    function updateThemeIcon() {
      if (!themeBtn) return;
      const isDark = document.body.classList.contains("dark-theme");
      themeBtn.setAttribute(
        "aria-label",
        isDark ? "Switch to Light Mode" : "Switch to Dark Mode"
      );
      themeBtn.title = isDark ? "Switch to Light Mode" : "Switch to Dark Mode";
      themeBtn.textContent = isDark ? "☀" : "☾";
    }

    updateThemeIcon();

    if (themeBtn) {
      themeBtn.addEventListener("click", function () {
        document.body.classList.toggle("dark-theme");
        const isDark = document.body.classList.contains("dark-theme");
        localStorage.setItem(STORAGE_KEYS.THEME, isDark ? "dark" : "light");
        updateThemeIcon();
      });
    }
  }

  function initMobileMenu() {
    const menuBtn = document.getElementById("menu-toggle-btn");
    const navLinks = document.getElementById("primary-nav-links");
    if (!menuBtn || !navLinks) return;

    menuBtn.addEventListener("click", function () {
      const isOpen = navLinks.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", String(isOpen));
    });
  }

  function initUserSessionHeader() {
    if (!window.LearnSphereAuth) return;
    const session = window.LearnSphereAuth.getSession();
    const userBadge = document.getElementById("nav-user-badge");
    const logoutBtn = document.getElementById("logout-btn");

    if (userBadge && session) {
      userBadge.textContent = "Hi, " + session.name.split(" ")[0];
    }

    if (logoutBtn) {
      logoutBtn.addEventListener("click", function () {
        window.LearnSphereAuth.logoutUser("logged_out");
      });
    }
  }

  /* ------------------------------------------------------------------------
     2. Home Page Logic (index.html)
     ------------------------------------------------------------------------ */
  function initHomePage() {
    const featuredContainer = document.getElementById("featured-courses-grid");
    const newsletterForm = document.getElementById("newsletter-form");

    // Animate hero counters smoothly
    const counters = document.querySelectorAll("[data-count-target]");
    counters.forEach(function (el) {
      const target = Number(el.getAttribute("data-count-target"));
      const suffix = el.getAttribute("data-count-suffix") || "";
      let current = 0;
      const step = Math.max(1, Math.ceil(target / 30));
      const timer = setInterval(function () {
        current += step;
        if (current >= target) {
          el.textContent = target + suffix;
          clearInterval(timer);
        } else {
          el.textContent = current + suffix;
        }
      }, 25);
    });

    // Render top 3 featured courses dynamically
    if (featuredContainer && typeof COURSES_DATA !== "undefined") {
      const topThree = COURSES_DATA.slice(0, 3);
      featuredContainer.innerHTML = topThree
        .map(function (course) {
          return (
            '<article class="card course-card">' +
            "<div>" +
            '<div class="course-top">' +
            '<span class="badge badge-primary">' + course.category + "</span>" +
            '<span class="badge badge-accent">' + course.level + "</span>" +
            "</div>" +
            "<h3>" + course.title + "</h3>" +
            "<p>" + course.summary + "</p>" +
            "</div>" +
            "<div>" +
            '<div class="course-meta">' +
            "<span>⏱ " + course.duration + "</span>" +
            "<span>★ " + course.rating + "</span>" +
            "</div>" +
            '<a href="courses.html" class="btn btn-secondary btn-full">Explore Track</a>' +
            "</div>" +
            "</article>"
          );
        })
        .join("");
    }

    // Quick newsletter signup validation
    if (newsletterForm) {
      newsletterForm.addEventListener("submit", function (event) {
        event.preventDefault();
        const emailInput = document.getElementById("newsletter-email");
        const msgBox = document.getElementById("newsletter-msg");
        const email = emailInput.value.trim();
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(email)) {
          msgBox.className = "alert alert-danger";
          msgBox.textContent = "Please enter a valid email address.";
          return;
        }

        msgBox.className = "alert alert-success";
        msgBox.textContent =
          "Subscribed! Weekly study roadmaps will be sent to " + email + ".";
        newsletterForm.reset();
      });
    }
  }

  /* ------------------------------------------------------------------------
     3. Courses Catalog Page Logic (courses.html)
     ------------------------------------------------------------------------ */
  function initCoursesPage() {
    const grid = document.getElementById("courses-catalog-grid");
    if (!grid || typeof COURSES_DATA === "undefined") return;

    const searchInput = document.getElementById("course-search");
    const levelSelect = document.getElementById("level-filter");
    const filterButtons = document.querySelectorAll(".filter-btn[data-category]");
    const emptyState = document.getElementById("courses-empty");
    const modal = document.getElementById("course-modal");
    const modalTitle = document.getElementById("modal-course-title");
    const modalBody = document.getElementById("modal-course-body");
    const closeModalBtn = document.getElementById("close-course-modal");

    let activeCategory = "All";

    function getEnrolledIds() {
      return readStorage(STORAGE_KEYS.ENROLLED, []);
    }

    function toggleEnroll(courseId) {
      const enrolled = getEnrolledIds();
      const idx = enrolled.indexOf(courseId);
      if (idx === -1) {
        enrolled.push(courseId);
        showToast("Course added to your Learner Dashboard!");
      } else {
        enrolled.splice(idx, 1);
        showToast("Course removed from your Dashboard.");
      }
      writeStorage(STORAGE_KEYS.ENROLLED, enrolled);
      renderCourses();
    }

    function openCourseModal(courseId) {
      const course = COURSES_DATA.find(function (c) {
        return c.id === courseId;
      });
      if (!course || !modal) return;

      modalTitle.textContent = course.title;
      modalBody.innerHTML =
        '<p style="margin-bottom:0.85rem;color:var(--text-secondary);">' +
        course.summary +
        "</p>" +
        '<p style="font-size:0.9rem;margin-bottom:1rem;"><strong>Instructor:</strong> ' +
        course.instructor +
        " &nbsp;|&nbsp; <strong>Duration:</strong> " +
        course.duration +
        " &nbsp;|&nbsp; <strong>Lessons:</strong> " +
        course.lessons +
        "</p>" +
        '<h4 style="margin-bottom:0.6rem;">Curriculum Modules</h4>' +
        '<ul style="padding-left:1.25rem;display:flex;flex-direction:column;gap:0.45rem;color:var(--text-secondary);">' +
        course.modules
          .map(function (mod) {
            return "<li>" + mod + "</li>";
          })
          .join("") +
        "</ul>";

      modal.classList.add("show");
    }

    function renderCourses() {
      const query = searchInput ? searchInput.value.trim().toLowerCase() : "";
      const selectedLevel = levelSelect ? levelSelect.value : "All";
      const enrolled = getEnrolledIds();

      const filtered = COURSES_DATA.filter(function (course) {
        const matchesCat =
          activeCategory === "All" || course.category === activeCategory;
        const matchesLevel =
          selectedLevel === "All" || course.level === selectedLevel;
        const matchesSearch =
          course.title.toLowerCase().includes(query) ||
          course.summary.toLowerCase().includes(query) ||
          course.instructor.toLowerCase().includes(query);
        return matchesCat && matchesLevel && matchesSearch;
      });

      if (filtered.length === 0) {
        grid.innerHTML = "";
        if (emptyState) emptyState.style.display = "block";
        return;
      }

      if (emptyState) emptyState.style.display = "none";

      grid.innerHTML = filtered
        .map(function (course) {
          const isEnrolled = enrolled.includes(course.id);
          return (
            '<article class="card course-card">' +
            "<div>" +
            '<div class="course-top">' +
            '<span class="badge badge-primary">' + course.category + "</span>" +
            '<span class="badge badge-warning">' + course.level + "</span>" +
            "</div>" +
            "<h3>" + course.title + "</h3>" +
            "<p>" + course.summary + "</p>" +
            "</div>" +
            "<div>" +
            '<div class="course-meta">' +
            "<span>👤 " + course.instructor + "</span>" +
            "<span>⏱ " + course.duration + "</span>" +
            "<span>★ " + course.rating + "</span>" +
            "</div>" +
            '<div class="course-actions">' +
            '<button class="btn btn-secondary btn-sm view-syllabus-btn" data-id="' +
            course.id +
            '">Syllabus</button>' +
            '<button class="btn ' +
            (isEnrolled ? "btn-accent" : "btn-primary") +
            ' btn-sm enroll-btn" data-id="' +
            course.id +
            '" style="flex:1;">' +
            (isEnrolled ? "✓ Enrolled" : "+ Enroll Now") +
            "</button>" +
            "</div>" +
            "</div>" +
            "</article>"
          );
        })
        .join("");
    }

    filterButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        filterButtons.forEach(function (b) {
          b.classList.remove("active");
        });
        btn.classList.add("active");
        activeCategory = btn.getAttribute("data-category");
        renderCourses();
      });
    });

    if (searchInput) searchInput.addEventListener("input", renderCourses);
    if (levelSelect) levelSelect.addEventListener("change", renderCourses);

    // Event delegation for syllabus & enroll buttons
    grid.addEventListener("click", function (event) {
      const syllabusBtn = event.target.closest(".view-syllabus-btn");
      const enrollBtn = event.target.closest(".enroll-btn");
      if (syllabusBtn) {
        openCourseModal(syllabusBtn.getAttribute("data-id"));
      } else if (enrollBtn) {
        toggleEnroll(enrollBtn.getAttribute("data-id"));
      }
    });

    if (closeModalBtn && modal) {
      closeModalBtn.addEventListener("click", function () {
        modal.classList.remove("show");
      });
      modal.addEventListener("click", function (event) {
        if (event.target === modal) modal.classList.remove("show");
      });
    }

    renderCourses();
  }

  /* ------------------------------------------------------------------------
     4. Pricing & Subscription Page Logic (pricing.html)
     ------------------------------------------------------------------------ */
  function initPricingPage() {
    const pricingGrid = document.getElementById("pricing-cards-grid");
    if (!pricingGrid || typeof PLANS_DATA === "undefined") return;

    const billingToggleBtn = document.getElementById("billing-toggle-btn");
    const promoInput = document.getElementById("promo-code-input");
    const applyPromoBtn = document.getElementById("apply-promo-btn");
    const promoStatus = document.getElementById("promo-status");

    const modal = document.getElementById("checkout-modal");
    const closeCheckoutBtn = document.getElementById("close-checkout-modal");
    const checkoutForm = document.getElementById("checkout-form");
    const selectedPlanSummary = document.getElementById("selected-plan-summary");

    let isAnnual = false;
    let discountPercent = 0;
    let selectedPlanObj = null;

    function getDiscountedPrice(rawPrice) {
      if (discountPercent === 0) return rawPrice;
      return Math.round(rawPrice * (1 - discountPercent / 100));
    }

    function renderPlans() {
      const activeSavedPlan = readStorage(STORAGE_KEYS.PLAN, null);

      pricingGrid.innerHTML = PLANS_DATA.map(function (plan) {
        const basePrice = isAnnual ? plan.annualPrice : plan.monthlyPrice;
        const finalPrice = getDiscountedPrice(basePrice);
        const isCurrent =
          activeSavedPlan && activeSavedPlan.id === plan.id;

        return (
          '<article class="card pricing-card' +
          (plan.featured ? " featured" : "") +
          '">' +
          (plan.featured ? '<span class="popular-ribbon">Most Popular</span>' : "") +
          "<div>" +
          "<h3>" + plan.name + "</h3>" +
          "<p>" + plan.description + "</p>" +
          '<div class="price-amount">$' +
          finalPrice +
          "<span> / month" +
          (isAnnual ? " (billed yearly)" : "") +
          "</span></div>" +
          (discountPercent > 0
            ? '<p style="font-size:0.82rem;color:var(--success);font-weight:600;">20% promo applied (was $' +
              basePrice +
              "/mo)</p>"
            : "") +
          '<ul class="plan-features">' +
          plan.features
            .map(function (feat) {
              return (
                '<li><span class="check-icon">✓</span><span>' +
                feat +
                "</span></li>"
              );
            })
            .join("") +
          "</ul>" +
          "</div>" +
          '<button class="btn ' +
          (isCurrent
            ? "btn-accent"
            : plan.featured
            ? "btn-primary"
            : "btn-secondary") +
          ' btn-full choose-plan-btn" data-plan-id="' +
          plan.id +
          '">' +
          (isCurrent ? "✓ Current Active Plan" : "Choose " + plan.name) +
          "</button>" +
          "</article>"
        );
      }).join("");
    }

    if (billingToggleBtn) {
      billingToggleBtn.addEventListener("click", function () {
        isAnnual = !isAnnual;
        billingToggleBtn.classList.toggle("annual", isAnnual);
        billingToggleBtn.setAttribute("aria-pressed", String(isAnnual));
        renderPlans();
      });
    }

    if (applyPromoBtn && promoInput) {
      applyPromoBtn.addEventListener("click", function () {
        const code = promoInput.value.trim().toUpperCase();
        if (code === "LEARN20") {
          discountPercent = 20;
          promoStatus.className = "alert alert-success";
          promoStatus.textContent = "Promo code LEARN20 applied! 20% discount active.";
        } else {
          discountPercent = 0;
          promoStatus.className = "alert alert-danger";
          promoStatus.textContent = "Invalid promo code. Try LEARN20 for 20% off.";
        }
        renderPlans();
      });
    }

    pricingGrid.addEventListener("click", function (event) {
      const btn = event.target.closest(".choose-plan-btn");
      if (!btn) return;
      const planId = btn.getAttribute("data-plan-id");
      selectedPlanObj = PLANS_DATA.find(function (p) {
        return p.id === planId;
      });
      if (!selectedPlanObj || !modal) return;

      const basePrice = isAnnual
        ? selectedPlanObj.annualPrice
        : selectedPlanObj.monthlyPrice;
      const finalPrice = getDiscountedPrice(basePrice);

      selectedPlanSummary.textContent =
        selectedPlanObj.name +
        " — $" +
        finalPrice +
        "/month (" +
        (isAnnual ? "Annual Billing" : "Monthly Billing") +
        ")";
      modal.classList.add("show");
    });

    if (closeCheckoutBtn && modal) {
      closeCheckoutBtn.addEventListener("click", function () {
        modal.classList.remove("show");
      });
      modal.addEventListener("click", function (event) {
        if (event.target === modal) modal.classList.remove("show");
      });
    }

    if (checkoutForm) {
      checkoutForm.addEventListener("submit", function (event) {
        event.preventDefault();
        const studentName = document.getElementById("sub-name").value.trim();
        const studentEmail = document.getElementById("sub-email").value.trim();
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (studentName.length < 2) {
          showToast("Please enter your full name.");
          return;
        }
        if (!emailRegex.test(studentEmail)) {
          showToast("Please enter a valid email address.");
          return;
        }

        const basePrice = isAnnual
          ? selectedPlanObj.annualPrice
          : selectedPlanObj.monthlyPrice;
        const finalPrice = getDiscountedPrice(basePrice);

        writeStorage(STORAGE_KEYS.PLAN, {
          id: selectedPlanObj.id,
          name: selectedPlanObj.name,
          billing: isAnnual ? "Annual" : "Monthly",
          price: finalPrice,
          subscriber: studentName,
          email: studentEmail,
          activatedAt: new Date().toLocaleDateString()
        });

        modal.classList.remove("show");
        checkoutForm.reset();
        renderPlans();
        showToast("Subscription activated! Visit My Learning to track progress.");
      });
    }

    renderPlans();
  }

  /* ------------------------------------------------------------------------
     5. Learner Dashboard Page Logic (dashboard.html)
     ------------------------------------------------------------------------ */
  function initDashboardPage() {
    const userCard = document.getElementById("dashboard-user-card");
    const planBox = document.getElementById("dashboard-plan-box");
    const enrolledBox = document.getElementById("dashboard-enrolled-list");
    const checklistBox = document.getElementById("dashboard-checklist");
    const progressBar = document.getElementById("overall-progress-fill");
    const progressLabel = document.getElementById("overall-progress-text");
    const notesArea = document.getElementById("study-notes-input");
    const saveNotesBtn = document.getElementById("save-notes-btn");
    const resetDemoBtn = document.getElementById("reset-demo-btn");

    if (!planBox || !enrolledBox || typeof COURSES_DATA === "undefined") return;

    if (userCard && window.LearnSphereAuth) {
      const session = window.LearnSphereAuth.getSession();
      if (session) {
        userCard.innerHTML =
          '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.75rem;">' +
          "<div>" +
          '<span class="badge badge-primary">Active Session</span>' +
          '<h3 style="margin-top:0.45rem;">Welcome, ' +
          escapeHTML(session.name) +
          "</h3>" +
          "<p>" +
          escapeHTML(session.email) +
          " &bull; Track: <strong>" +
          escapeHTML(session.track) +
          "</strong> &bull; Signed in at " +
          escapeHTML(session.loggedInAt) +
          "</p>" +
          "</div>" +
          '<span class="badge badge-warning">Refresh clears session</span>' +
          "</div>";
      }
    }

    function renderPlanSummary() {
      const plan = readStorage(STORAGE_KEYS.PLAN, null);
      if (!plan) {
        planBox.innerHTML =
          "<h3>No Active Subscription</h3>" +
          '<p style="margin:0.5rem 0 1rem;">You are currently browsing on a Free Preview. Pick a plan to unlock full certificates and mentorship.</p>' +
          '<a href="pricing.html" class="btn btn-primary btn-sm">Choose a Plan</a>';
      } else {
        planBox.innerHTML =
          '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.75rem;">' +
          "<div>" +
          '<span class="badge badge-success">Active Subscription</span>' +
          '<h3 style="margin-top:0.5rem;">' +
          plan.name +
          " (" +
          plan.billing +
          ")</h3>" +
          "<p>Subscriber: <strong>" +
          escapeHTML(plan.subscriber) +
          "</strong> &bull; $" +
          plan.price +
          "/mo &bull; Started " +
          escapeHTML(plan.activatedAt) +
          "</p>" +
          "</div>" +
          '<a href="pricing.html" class="btn btn-secondary btn-sm">Change Plan</a>' +
          "</div>";
      }
    }

    function renderEnrolledCourses() {
      const enrolledIds = readStorage(STORAGE_KEYS.ENROLLED, []);
      if (enrolledIds.length === 0) {
        enrolledBox.innerHTML =
          '<p style="color:var(--text-muted);margin-bottom:1rem;">No courses enrolled yet. Explore the catalog to add learning tracks.</p>' +
          '<a href="courses.html" class="btn btn-primary btn-sm">Browse Courses</a>';
        return;
      }

      const enrolledCourses = COURSES_DATA.filter(function (c) {
        return enrolledIds.includes(c.id);
      });

      enrolledBox.innerHTML = enrolledCourses
        .map(function (course) {
          return (
            '<div class="track-preview-item" style="margin-bottom:0.75rem;">' +
            "<div>" +
            "<h4>" + course.title + "</h4>" +
            "<p>" + course.category + " &bull; " + course.duration + "</p>" +
            "</div>" +
            '<button class="btn btn-secondary btn-sm remove-course-btn" data-id="' +
            course.id +
            '">Remove</button>' +
            "</div>"
          );
        })
        .join("");
    }

    const DEFAULT_MILESTONES = [
      { id: "m1", text: "Complete HTML5 Semantic Structure Lesson" },
      { id: "m2", text: "Build Responsive Card Layout with CSS Grid" },
      { id: "m3", text: "Practice DOM Events & Form Validation in JS" },
      { id: "m4", text: "Complete Weekly Checkpoint Quiz" }
    ];

    function renderChecklist() {
      const completedMap = readStorage(STORAGE_KEYS.PROGRESS, {});
      let doneCount = 0;

      checklistBox.innerHTML = DEFAULT_MILESTONES.map(function (item) {
        const checked = Boolean(completedMap[item.id]);
        if (checked) doneCount++;
        return (
          '<label class="checklist-item' +
          (checked ? " completed" : "") +
          '">' +
          '<input type="checkbox" data-milestone="' +
          item.id +
          '" ' +
          (checked ? "checked" : "") +
          " />" +
          "<span>" +
          item.text +
          "</span>" +
          "</label>"
        );
      }).join("");

      const percent = Math.round((doneCount / DEFAULT_MILESTONES.length) * 100);
      progressBar.style.width = percent + "%";
      progressLabel.textContent =
        percent + "% Complete (" + doneCount + " of " + DEFAULT_MILESTONES.length + " milestones)";
    }

    enrolledBox.addEventListener("click", function (event) {
      const btn = event.target.closest(".remove-course-btn");
      if (!btn) return;
      const id = btn.getAttribute("data-id");
      const updated = readStorage(STORAGE_KEYS.ENROLLED, []).filter(function (c) {
        return c !== id;
      });
      writeStorage(STORAGE_KEYS.ENROLLED, updated);
      renderEnrolledCourses();
      showToast("Course removed from dashboard.");
    });

    checklistBox.addEventListener("change", function (event) {
      const checkbox = event.target;
      if (checkbox.type !== "checkbox") return;
      const milestoneId = checkbox.getAttribute("data-milestone");
      const completedMap = readStorage(STORAGE_KEYS.PROGRESS, {});
      completedMap[milestoneId] = checkbox.checked;
      writeStorage(STORAGE_KEYS.PROGRESS, completedMap);
      renderChecklist();
    });

    if (notesArea) {
      notesArea.value = readStorage(STORAGE_KEYS.NOTES, "");
    }

    if (saveNotesBtn && notesArea) {
      saveNotesBtn.addEventListener("click", function () {
        writeStorage(STORAGE_KEYS.NOTES, notesArea.value);
        showToast("Study notes saved locally!");
      });
    }

    if (resetDemoBtn) {
      resetDemoBtn.addEventListener("click", function () {
        localStorage.removeItem(STORAGE_KEYS.ENROLLED);
        localStorage.removeItem(STORAGE_KEYS.PLAN);
        localStorage.removeItem(STORAGE_KEYS.PROGRESS);
        localStorage.removeItem(STORAGE_KEYS.NOTES);
        if (notesArea) notesArea.value = "";
        renderPlanSummary();
        renderEnrolledCourses();
        renderChecklist();
        showToast("Dashboard data cleared.");
      });
    }

    renderPlanSummary();
    renderEnrolledCourses();
    renderChecklist();
  }

  /* ------------------------------------------------------------------------
     6. Contact & FAQ Page Logic (contact.html)
     ------------------------------------------------------------------------ */
  function initContactPage() {
    const faqContainer = document.getElementById("faq-accordion-list");
    const contactForm = document.getElementById("contact-support-form");

    if (faqContainer && typeof FAQ_DATA !== "undefined") {
      faqContainer.innerHTML = FAQ_DATA.map(function (item, index) {
        return (
          '<div class="faq-item' +
          (index === 0 ? " open" : "") +
          '">' +
          '<button class="faq-question" type="button">' +
          "<span>" +
          item.question +
          "</span>" +
          '<span class="faq-symbol">' +
          (index === 0 ? "−" : "+") +
          "</span>" +
          "</button>" +
          '<div class="faq-answer"><p>' +
          item.answer +
          "</p></div>" +
          "</div>"
        );
      }).join("");

      faqContainer.addEventListener("click", function (event) {
        const questionBtn = event.target.closest(".faq-question");
        if (!questionBtn) return;
        const faqItem = questionBtn.parentElement;
        const isOpen = faqItem.classList.toggle("open");
        questionBtn.querySelector(".faq-symbol").textContent = isOpen ? "−" : "+";
      });
    }

    if (contactForm) {
      contactForm.addEventListener("submit", function (event) {
        event.preventDefault();

        const nameInput = document.getElementById("contact-name");
        const emailInput = document.getElementById("contact-email");
        const topicInput = document.getElementById("contact-topic");
        const msgInput = document.getElementById("contact-message");

        const errName = document.getElementById("err-contact-name");
        const errEmail = document.getElementById("err-contact-email");
        const errMsg = document.getElementById("err-contact-message");
        const resultBox = document.getElementById("contact-form-result");

        errName.textContent = "";
        errEmail.textContent = "";
        errMsg.textContent = "";
        resultBox.innerHTML = "";

        let isValid = true;
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (nameInput.value.trim().length < 2) {
          errName.textContent = "Name must be at least 2 characters.";
          isValid = false;
        }
        if (!emailRegex.test(emailInput.value.trim())) {
          errEmail.textContent = "Please enter a valid email address.";
          isValid = false;
        }
        if (msgInput.value.trim().length < 10) {
          errMsg.textContent = "Message must be at least 10 characters long.";
          isValid = false;
        }

        if (!isValid) return;

        resultBox.innerHTML =
          '<div class="alert alert-success">Thank you, <strong>' +
          escapeHTML(nameInput.value.trim()) +
          "</strong>! Your inquiry regarding <em>" +
          escapeHTML(topicInput.value) +
          "</em> has been logged. Our support team will reply shortly.</div>";

        contactForm.reset();
        showToast("Inquiry submitted successfully!");
      });
    }
  }

  /* ------------------------------------------------------------------------
     7. Login & Registration Page Logic (login.html)
     ------------------------------------------------------------------------ */
  function initLoginPage() {
    if (!window.LearnSphereAuth) return;

    const reasonBanner = document.getElementById("auth-reason-banner");
    const tabButtons = document.querySelectorAll(".auth-tab-btn[data-auth-tab]");
    const panelLogin = document.getElementById("panel-login");
    const panelRegister = document.getElementById("panel-register");

    const loginForm = document.getElementById("login-form");
    const registerForm = document.getElementById("register-form");
    const fillDemoBtn = document.getElementById("fill-demo-btn");

    const regPasswordInput = document.getElementById("reg-password");
    const strengthHint = document.getElementById("reg-strength-hint");

    // Ensure credentials never remain pre-filled after reload
    if (loginForm) loginForm.reset();
    if (registerForm) registerForm.reset();

    // Display context banner if redirected by refresh or logout
    const params = new URLSearchParams(window.location.search);
    const reason = params.get("reason");
    if (reasonBanner) {
      if (reason === "refresh") {
        reasonBanner.className = "alert alert-danger";
        reasonBanner.style.marginTop = "0";
        reasonBanner.style.marginBottom = "1rem";
        reasonBanner.textContent =
          "Page refreshed — your active login session was cleared. Please sign in again.";
      } else if (reason === "logged_out") {
        reasonBanner.className = "alert alert-success";
        reasonBanner.style.marginTop = "0";
        reasonBanner.style.marginBottom = "1rem";
        reasonBanner.textContent = "You have been signed out safely.";
      } else if (reason === "auth_required") {
        reasonBanner.className = "alert alert-danger";
        reasonBanner.style.marginTop = "0";
        reasonBanner.style.marginBottom = "1rem";
        reasonBanner.textContent = "Please sign in to access LearnSphere pages.";
      }
    }

    function switchTab(targetTab) {
      tabButtons.forEach(function (btn) {
        const isMatch = btn.getAttribute("data-auth-tab") === targetTab;
        btn.classList.toggle("active", isMatch);
        btn.setAttribute("aria-selected", String(isMatch));
      });
      if (panelLogin) panelLogin.classList.toggle("active", targetTab === "login");
      if (panelRegister) panelRegister.classList.toggle("active", targetTab === "register");
    }

    tabButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        switchTab(btn.getAttribute("data-auth-tab"));
      });
    });

    // Show/Hide Password Toggles
    document.querySelectorAll(".password-toggle[data-toggle-target]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const targetId = btn.getAttribute("data-toggle-target");
        const input = document.getElementById(targetId);
        if (!input) return;
        const showing = input.type === "text";
        input.type = showing ? "password" : "text";
        btn.textContent = showing ? "Show" : "Hide";
      });
    });

    // Quick Demo Credentials Filler
    if (fillDemoBtn) {
      fillDemoBtn.addEventListener("click", function () {
        switchTab("login");
        const demo = window.LearnSphereAuth.demoAccount;
        document.getElementById("login-email").value = demo.email;
        document.getElementById("login-password").value = demo.password;
        showToast("Demo credentials filled. Click Sign In!");
      });
    }

    // Live Password Strength Indicator on Registration
    if (regPasswordInput && strengthHint) {
      regPasswordInput.addEventListener("input", function () {
        const val = regPasswordInput.value;
        if (!val) {
          strengthHint.textContent = "";
          return;
        }
        const hasUpper = /[A-Z]/.test(val);
        const hasNum = /[0-9]/.test(val);
        const hasSpecial = /[^A-Za-z0-9]/.test(val);
        if (val.length >= 8 && hasUpper && hasNum && hasSpecial) {
          strengthHint.style.color = "var(--success)";
          strengthHint.textContent = "Password strength: Strong";
        } else if (val.length >= 6 && (hasNum || hasUpper)) {
          strengthHint.style.color = "var(--warning)";
          strengthHint.textContent = "Password strength: Medium";
        } else {
          strengthHint.style.color = "var(--danger)";
          strengthHint.textContent = "Password strength: Weak (use 6+ chars, letters & numbers)";
        }
      });
    }

    // Login Form Submission
    if (loginForm) {
      loginForm.addEventListener("submit", function (event) {
        event.preventDefault();
        const emailInput = document.getElementById("login-email");
        const passwordInput = document.getElementById("login-password");
        const errEmail = document.getElementById("err-login-email");
        const errPass = document.getElementById("err-login-password");
        const statusBox = document.getElementById("login-form-status");

        errEmail.textContent = "";
        errPass.textContent = "";
        statusBox.className = "";
        statusBox.textContent = "";

        const email = emailInput.value.trim();
        const password = passwordInput.value;
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        let valid = true;

        if (!emailRegex.test(email)) {
          errEmail.textContent = "Please enter a valid email address.";
          valid = false;
        }
        if (password.length < 6) {
          errPass.textContent = "Password must be at least 6 characters.";
          valid = false;
        }
        if (!valid) return;

        const result = window.LearnSphereAuth.loginUser(email, password);
        if (!result.ok) {
          statusBox.className = "alert alert-danger";
          statusBox.textContent = result.message;
          return;
        }

        window.location.href = "index.html";
      });
    }

    // Registration Form Submission
    if (registerForm) {
      registerForm.addEventListener("submit", function (event) {
        event.preventDefault();
        const nameInput = document.getElementById("reg-name");
        const emailInput = document.getElementById("reg-email");
        const trackInput = document.getElementById("reg-track");
        const passInput = document.getElementById("reg-password");
        const confirmInput = document.getElementById("reg-confirm-password");
        const termsInput = document.getElementById("reg-terms");

        const errName = document.getElementById("err-reg-name");
        const errEmail = document.getElementById("err-reg-email");
        const errPass = document.getElementById("err-reg-password");
        const errConfirm = document.getElementById("err-reg-confirm");
        const errTerms = document.getElementById("err-reg-terms");
        const regStatus = document.getElementById("register-form-status");
        const loginStatus = document.getElementById("login-form-status");

        errName.textContent = "";
        errEmail.textContent = "";
        errPass.textContent = "";
        errConfirm.textContent = "";
        errTerms.textContent = "";
        regStatus.className = "";
        regStatus.textContent = "";

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        let valid = true;

        if (nameInput.value.trim().length < 2) {
          errName.textContent = "Full name must be at least 2 characters.";
          valid = false;
        }
        if (!emailRegex.test(emailInput.value.trim())) {
          errEmail.textContent = "Please enter a valid email address.";
          valid = false;
        }
        if (passInput.value.length < 6) {
          errPass.textContent = "Password must be at least 6 characters.";
          valid = false;
        }
        if (confirmInput.value !== passInput.value) {
          errConfirm.textContent = "Passwords do not match.";
          valid = false;
        }
        if (!termsInput.checked) {
          errTerms.textContent = "Please accept the Student Terms to register.";
          valid = false;
        }

        if (!valid) return;

        const res = window.LearnSphereAuth.registerUser({
          name: nameInput.value,
          email: emailInput.value,
          password: passInput.value,
          track: trackInput.value
        });

        if (!res.ok) {
          regStatus.className = "alert alert-danger";
          regStatus.textContent = res.message;
          return;
        }

        registerForm.reset();
        if (strengthHint) strengthHint.textContent = "";
        switchTab("login");
        if (loginStatus) {
          loginStatus.className = "alert alert-success";
          loginStatus.textContent =
            "Registration successful for " +
            res.user.email +
            "! Please sign in with your credentials.";
        }
        showToast("Account registered! Please sign in.");
      });
    }
  }

  /* ------------------------------------------------------------------------
     Bootstrap on DOMContentLoaded
     ------------------------------------------------------------------------ */
  document.addEventListener("DOMContentLoaded", function () {
    initTheme();
    initMobileMenu();
    initUserSessionHeader();

    const page = document.body.getAttribute("data-page");
    if (page === "login") initLoginPage();
    if (page === "home") initHomePage();
    if (page === "courses") initCoursesPage();
    if (page === "pricing") initPricingPage();
    if (page === "dashboard") initDashboardPage();
    if (page === "contact") initContactPage();
  });
})();
