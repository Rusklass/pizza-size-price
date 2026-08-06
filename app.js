/* =============================================
   PIZZA SIZE PRICE — APPLICATION LOGIC
   ============================================= */

(function () {
    'use strict';

    // --- State ---
    const state = {
        pizzas: [
            { id: 1, name: 'Small', diameter: 25, price: 8 },
            { id: 2, name: 'Medium', diameter: 30, price: 11 },
            { id: 3, name: 'Large', diameter: 35, price: 14 },
        ],
        unit: 'cm',       // 'cm' | 'in'
        currency: '€',
        theme: 'dark',
        nextId: 4,
        maxPizzas: 5,
    };

    // Conversion factors
    const CM_PER_INCH = 2.54;
    const SQ_CM_PER_SQ_INCH = CM_PER_INCH * CM_PER_INCH;

    // Default sizes in cm for new pizzas
    const DEFAULT_PIZZAS = [
        { name: 'Small', diameter: 25, price: 8 },
        { name: 'Medium', diameter: 30, price: 11 },
        { name: 'Large', diameter: 35, price: 14 },
        { name: 'XL', diameter: 40, price: 17 },
        { name: 'XXL', diameter: 50, price: 22 },
    ];

    // --- DOM Refs ---
    const els = {
        pizzaCards: document.getElementById('pizza-cards'),
        pizzaCircles: document.getElementById('pizza-circles'),
        resultsGrid: document.getElementById('results-grid'),
        addBtn: document.getElementById('add-pizza-btn'),
        currencySelect: document.getElementById('currency-select'),
        unitToggle: document.getElementById('unit-toggle'),
        themeToggle: document.getElementById('theme-toggle'),
        resultsSection: document.getElementById('results-section'),
    };

    // --- Utility: Animated Counter ---
    class AnimatedCounter {
        constructor() {
            this.animations = new Map();
        }

        animate(element, targetValue, format, duration = 400) {
            const key = element;
            if (this.animations.has(key)) {
                cancelAnimationFrame(this.animations.get(key));
            }

            const currentText = element.textContent.replace(/[^0-9.,-]/g, '').replace(',', '.');
            const startValue = parseFloat(currentText) || 0;
            const startTime = performance.now();

            const tick = (now) => {
                const elapsed = now - startTime;
                const progress = Math.min(elapsed / duration, 1);
                // Ease out cubic
                const eased = 1 - Math.pow(1 - progress, 3);
                const current = startValue + (targetValue - startValue) * eased;

                element.textContent = format(current);

                if (progress < 1) {
                    this.animations.set(key, requestAnimationFrame(tick));
                } else {
                    this.animations.delete(key);
                    element.textContent = format(targetValue);
                }
            };

            requestAnimationFrame(tick);
        }
    }

    const counter = new AnimatedCounter();

    // --- Calculations ---
    function calcArea(diameterCm) {
        const radius = diameterCm / 2;
        return Math.PI * radius * radius;
    }

    function calcPricePerUnit(price, areaCm2, unit) {
        if (areaCm2 === 0 || price === 0) return 0;
        if (unit === 'in') {
            return price / (areaCm2 / SQ_CM_PER_SQ_INCH);
        }
        return price / areaCm2;
    }

    function convertDiameter(diameterCm, unit) {
        if (unit === 'in') return diameterCm / CM_PER_INCH;
        return diameterCm;
    }

    function convertArea(areaCm2, unit) {
        if (unit === 'in') return areaCm2 / SQ_CM_PER_SQ_INCH;
        return areaCm2;
    }

    function getResults() {
        const results = state.pizzas.map(p => {
            const area = calcArea(p.diameter);
            const pricePerUnit = calcPricePerUnit(p.price, area, state.unit);
            return {
                ...p,
                areaCm2: area,
                areaDisplay: convertArea(area, state.unit),
                pricePerUnit,
                diameterDisplay: convertDiameter(p.diameter, state.unit),
            };
        });

        // Find best and worst deals (lowest price per unit = best)
        const validResults = results.filter(r => r.pricePerUnit > 0);
        if (validResults.length >= 2) {
            const sorted = [...validResults].sort((a, b) => a.pricePerUnit - b.pricePerUnit);
            const bestId = sorted[0].id;
            const worstId = sorted[sorted.length - 1].id;
            const worstPrice = sorted[sorted.length - 1].pricePerUnit;

            results.forEach(r => {
                r.isBest = r.id === bestId;
                r.isWorst = r.id === worstId;
                if (r.pricePerUnit > 0 && worstPrice > 0) {
                    r.savingsPercent = ((worstPrice - r.pricePerUnit) / worstPrice) * 100;
                } else {
                    r.savingsPercent = 0;
                }
            });
        }

        return results;
    }

    // --- Render: Pizza Cards ---
    function renderCards() {
        const results = getResults();
        const unitLabel = state.unit === 'cm' ? 'cm' : 'in';
        const currSymbol = state.currency;

        // Build cards
        let cardsHTML = '';
        results.forEach((r, i) => {
            const diameterValue = r.diameterDisplay.toFixed(1);
            let badgeHTML = '';
            if (r.isBest) {
                badgeHTML = `<div class="deal-badge best">👑 Best Deal</div>`;
            } else if (r.isWorst) {
                badgeHTML = `<div class="deal-badge worst">Worst Value</div>`;
            }

            cardsHTML += `
                <div class="glass-card pizza-card" data-id="${r.id}" style="animation-delay: ${i * 0.08}s">
                    <div class="card-header">
                        <div class="card-title-group">
                            <div class="card-number">${i + 1}</div>
                            <input 
                                type="text" 
                                class="card-name-input" 
                                value="${escapeHtml(r.name)}" 
                                data-field="name" 
                                data-id="${r.id}"
                                maxlength="15"
                                id="name-${r.id}"
                                aria-label="Pizza name"
                            />
                        </div>
                        ${state.pizzas.length > 2 ? `
                            <button class="remove-btn" data-id="${r.id}" title="Remove pizza" aria-label="Remove ${r.name}">×</button>
                        ` : ''}
                    </div>
                    <div class="card-inputs">
                        <div class="input-group">
                            <label class="input-label" for="diameter-${r.id}">Diameter</label>
                            <div class="input-wrapper">
                                <input 
                                    type="number" 
                                    class="input-field" 
                                    value="${diameterValue}" 
                                    data-field="diameter" 
                                    data-id="${r.id}"
                                    min="1" 
                                    max="200" 
                                    step="0.1"
                                    id="diameter-${r.id}"
                                    aria-label="Pizza diameter in ${unitLabel}"
                                />
                                <span class="input-suffix">${unitLabel}</span>
                            </div>
                        </div>
                        <div class="input-group">
                            <label class="input-label" for="price-${r.id}">Price</label>
                            <div class="input-wrapper">
                                <input 
                                    type="number" 
                                    class="input-field" 
                                    value="${r.price}" 
                                    data-field="price" 
                                    data-id="${r.id}"
                                    min="0" 
                                    max="9999" 
                                    step="0.01"
                                    id="price-${r.id}"
                                    aria-label="Pizza price in ${currSymbol}"
                                />
                                <span class="input-suffix">${currSymbol}</span>
                            </div>
                        </div>
                    </div>
                    ${badgeHTML}
                </div>
            `;
        });

        els.pizzaCards.innerHTML = cardsHTML;

        // Update add button state
        els.addBtn.disabled = state.pizzas.length >= state.maxPizzas;

        // Update results
        renderResults(results);
        renderCircles(results);
    }

    // --- Render: Pizza Circles ---
    function renderCircles(results) {
        const maxDiameter = Math.max(...results.map(r => r.diameterDisplay), 1);
        const maxSize = 180; // max px for largest circle
        const minSize = 40;

        let html = '';
        results.forEach(r => {
            const ratio = r.diameterDisplay / maxDiameter;
            const size = Math.max(minSize, Math.round(ratio * maxSize));
            const bestClass = r.isBest ? 'best-deal' : '';

            html += `
                <div class="pizza-circle-wrapper ${bestClass}">
                    ${r.isBest ? '<span class="crown-badge">👑</span>' : ''}
                    <div class="pizza-circle" style="width: ${size}px; height: ${size}px;"></div>
                    <span class="pizza-circle-label">${escapeHtml(r.name)}</span>
                    <span class="pizza-circle-size">${r.diameterDisplay.toFixed(1)} ${state.unit}</span>
                </div>
            `;
        });

        els.pizzaCircles.innerHTML = html;
    }

    // --- Render: Results ---
    function renderResults(results) {
        const unitLabel = state.unit === 'cm' ? 'cm²' : 'in²';
        const currSymbol = state.currency;

        let html = '';
        results.forEach(r => {
            const highlightClass = r.isBest ? 'highlight' : '';
            let savingsHTML = '';

            if (r.isBest) {
                savingsHTML = `<div class="result-savings">👑 Best value!</div>`;
            } else if (r.savingsPercent !== undefined && r.savingsPercent !== 0) {
                const sign = r.savingsPercent > 0 ? '' : '+';
                const cls = r.savingsPercent > 0 ? '' : 'negative';
                savingsHTML = `<div class="result-savings ${cls}">${r.savingsPercent > 0 ? '↑' : '↓'} ${Math.abs(r.savingsPercent).toFixed(1)}% vs worst</div>`;
            }

            html += `
                <div class="result-item ${highlightClass}">
                    <span class="result-pizza-name">${escapeHtml(r.name)}</span>
                    <span class="result-value" data-counter="price-per-unit-${r.id}">${currSymbol}${r.pricePerUnit.toFixed(4)}</span>
                    <span class="result-label">per ${unitLabel}</span>
                    <span class="result-label" style="margin-top:4px; color: var(--text-secondary);">
                        Area: ${r.areaDisplay.toFixed(1)} ${unitLabel}
                    </span>
                    ${savingsHTML}
                </div>
            `;
        });

        els.resultsGrid.innerHTML = html;
    }

    // --- Event Handlers ---
    function handleInput(e) {
        const field = e.target.dataset.field;
        const id = parseInt(e.target.dataset.id);
        if (!field || !id) return;

        const pizza = state.pizzas.find(p => p.id === id);
        if (!pizza) return;

        if (field === 'name') {
            pizza.name = e.target.value || 'Pizza';
        } else if (field === 'diameter') {
            let val = parseFloat(e.target.value) || 0;
            // Convert display value back to cm for storage
            if (state.unit === 'in') {
                val = val * CM_PER_INCH;
            }
            pizza.diameter = val;
        } else if (field === 'price') {
            pizza.price = parseFloat(e.target.value) || 0;
        }

        // Update visuals without full re-render (to preserve focus)
        const results = getResults();
        renderCircles(results);
        renderResults(results);
        updateBadges(results);
    }

    function updateBadges(results) {
        document.querySelectorAll('.pizza-card').forEach(card => {
            const id = parseInt(card.dataset.id);
            const r = results.find(r => r.id === id);
            if (!r) return;

            // Remove existing badges
            const existing = card.querySelector('.deal-badge');
            if (existing) existing.remove();

            // Add new badge
            if (r.isBest) {
                card.insertAdjacentHTML('beforeend', '<div class="deal-badge best">👑 Best Deal</div>');
            } else if (r.isWorst) {
                card.insertAdjacentHTML('beforeend', '<div class="deal-badge worst">Worst Value</div>');
            }
        });
    }

    function addPizza() {
        if (state.pizzas.length >= state.maxPizzas) return;

        const nextDefault = DEFAULT_PIZZAS[state.pizzas.length] || {
            name: `Pizza ${state.pizzas.length + 1}`,
            diameter: 30 + state.pizzas.length * 5,
            price: 10 + state.pizzas.length * 3,
        };

        state.pizzas.push({
            id: state.nextId++,
            name: nextDefault.name,
            diameter: nextDefault.diameter,
            price: nextDefault.price,
        });

        renderCards();
    }

    function removePizza(id) {
        if (state.pizzas.length <= 2) return;

        const card = document.querySelector(`.pizza-card[data-id="${id}"]`);
        if (card) {
            card.classList.add('removing');
            setTimeout(() => {
                state.pizzas = state.pizzas.filter(p => p.id !== id);
                renderCards();
            }, 350);
        } else {
            state.pizzas = state.pizzas.filter(p => p.id !== id);
            renderCards();
        }
    }

    function setUnit(unit) {
        state.unit = unit;

        // Update toggle visual
        const toggle = els.unitToggle;
        toggle.dataset.active = unit;
        toggle.querySelectorAll('.toggle-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.unit === unit);
        });

        renderCards();
    }

    function setCurrency(currency) {
        state.currency = currency;
        renderCards();
    }

    function toggleTheme() {
        state.theme = state.theme === 'dark' ? 'light' : 'dark';
        document.documentElement.dataset.theme = state.theme;
        localStorage.setItem('pizza-theme', state.theme);
    }

    // --- Escape HTML ---
    function escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    // --- Initialize ---
    function init() {
        // Restore theme preference
        const savedTheme = localStorage.getItem('pizza-theme');
        if (savedTheme) {
            state.theme = savedTheme;
            document.documentElement.dataset.theme = savedTheme;
        }

        // Render initial state
        renderCards();

        // Event delegation for cards
        els.pizzaCards.addEventListener('input', handleInput);
        els.pizzaCards.addEventListener('click', (e) => {
            const removeBtn = e.target.closest('.remove-btn');
            if (removeBtn) {
                removePizza(parseInt(removeBtn.dataset.id));
            }
        });

        // Add pizza
        els.addBtn.addEventListener('click', addPizza);

        // Currency
        els.currencySelect.addEventListener('change', (e) => {
            setCurrency(e.target.value);
        });

        // Unit toggle
        els.unitToggle.addEventListener('click', (e) => {
            const btn = e.target.closest('.toggle-btn');
            if (btn) {
                setUnit(btn.dataset.unit);
            }
        });

        // Theme toggle
        els.themeToggle.addEventListener('click', toggleTheme);

        // Keyboard support for unit toggle
        els.unitToggle.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
                e.preventDefault();
                setUnit(state.unit === 'cm' ? 'in' : 'cm');
            }
        });
    }

    // Boot
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
