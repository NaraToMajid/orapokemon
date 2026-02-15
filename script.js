// ============= script.js =============
(function() {
    // ==================== TIER & CHANCE ====================
    const tiers = [
        "F-","F","F+","E-","E","E+","D-","D","D+",
        "C-","C","C+","B-","B","B+",
        "A-","A","A+","A++","AA+","AAA","AAA+","AAA++",
        "S-","S","S+","S++",
        "SSS-","SSS+","SSS++",
        "UR-","UR","UR+","UR++","MAX"
    ];

    // Chance: F- = 1:5, MAX = 1:5000 (eksponensial)
    function getChanceForTier(index) {
        const totalTiers = tiers.length;
        const minOdds = 5;      // 1:5
        const maxOdds = 5000;   // 1:5000
        const ratio = maxOdds / minOdds;
        const odds = Math.round(minOdds * Math.pow(ratio, index / (totalTiers - 1)));
        return odds;
    }

    function getTierIndex(total) {
        const minStat = 200, maxStat = 720;
        const norm = (Math.min(maxStat, Math.max(minStat, total)) - minStat) / (maxStat - minStat);
        return Math.floor(norm * (tiers.length - 1));
    }

    // ==================== ELEMEN DOM ====================
    const container = document.getElementById('card');
    const card = document.getElementById('cardBox');
    const auraMain = document.getElementById('aura');
    const auraSec = document.getElementById('auraSecondary');
    const tierEl = document.getElementById('tierText');
    const img = document.getElementById('pokemonImg');
    const bgImg = document.getElementById('bgPokemon');
    const nameEl = document.getElementById('pokemonName');
    const glitchRGB = document.getElementById('glitchRGB');
    const glitchScan = document.getElementById('glitchScanlines');

    const spinBtn = document.getElementById('spinBtn');
    const inventoryBtn = document.getElementById('inventoryBtn');
    const autoSpinBtn = document.getElementById('autoSpinBtn');
    const infoBtn = document.getElementById('infoBtn');
    const inventoryPage = document.getElementById('inventoryPage');
    const closeInventory = document.getElementById('closeInventory');
    const inventoryCategories = document.getElementById('inventoryCategories');
    const infoPage = document.getElementById('infoPage');
    const closeInfo = document.getElementById('closeInfo');
    const searchInput = document.getElementById('pokemonSearch');
    const searchBtn = document.getElementById('searchBtn');
    const searchResult = document.getElementById('searchResult');
    const searchImg = document.getElementById('searchImg');
    const searchText = document.getElementById('searchText');
    const chanceListDiv = document.getElementById('chanceList');

    let currentPower = 0;
    let currentTier = "F-";

    // ==================== LOCALSTORAGE INVENTORY ====================
    let inventoryMap = new Map(); // key: name|tier, value: { name, tier, tierIndex, imgUrl, count }

    function loadInventory() {
        try {
            const saved = localStorage.getItem('pokemonInventory');
            if (saved) {
                const arr = JSON.parse(saved);
                inventoryMap.clear();
                arr.forEach(item => {
                    const key = `${item.name}|${item.tier}`;
                    inventoryMap.set(key, item);
                });
            }
        } catch (e) {}
    }

    function saveInventory() {
        try {
            const arr = Array.from(inventoryMap.values());
            localStorage.setItem('pokemonInventory', JSON.stringify(arr));
        } catch (e) {}
    }

    function addToInventory(pokemon) {
        const key = `${pokemon.name}|${pokemon.tier}`;
        if (inventoryMap.has(key)) {
            const existing = inventoryMap.get(key);
            existing.count += 1;
        } else {
            inventoryMap.set(key, {
                name: pokemon.name,
                tier: pokemon.tier,
                tierIndex: pokemon.tierIndex,
                imgUrl: pokemon.imgUrl,
                count: 1
            });
        }
        saveInventory();
        renderInventory();
    }

    // Render inventory
    function renderInventory() {
        const grouped = {};
        tiers.forEach(t => grouped[t] = []);
        for (let item of inventoryMap.values()) {
            if (grouped[item.tier]) grouped[item.tier].push(item);
        }
        let html = '';
        for (let tier of tiers) {
            const items = grouped[tier] || [];
            if (items.length === 0) continue;
            html += `<div class="tier-category">`;
            html += `<div class="tier-title"><i class="fas fa-crown"></i> TIER ${tier} <span>(${items.reduce((acc, i) => acc + i.count, 0)} item)</span></div>`;
            html += `<div class="tier-grid">`;
            items.forEach(item => {
                html += `<div class="inventory-card-item" title="${item.name} (${item.tier}) x${item.count}">`;
                html += `<div class="item-tier">${item.tier}</div>`;
                html += `<div class="image-wrapper">`;
                if (item.imgUrl) {
                    html += `<img src="${item.imgUrl}" alt="${item.name}" loading="lazy">`;
                } else {
                    html += `<i class="fas fa-dragon" style="font-size:3rem; color:gold;"></i>`;
                }
                if (item.count > 1) {
                    html += `<span class="item-stack">x${item.count}</span>`;
                }
                html += `</div>`;
                html += `<div class="item-name">${item.name.substring(0,12)}</div>`;
                html += `</div>`;
            });
            html += `</div></div>`;
        }
        if (html === '') {
            html = '<div style="color:white; text-align:center; padding:50px;">Inventory kosong</div>';
        }
        inventoryCategories.innerHTML = html;
    }

    // ==================== RENDER CHANCE LIST ====================
    function renderChanceList() {
        let html = '';
        tiers.forEach((tier, idx) => {
            const odds = getChanceForTier(idx);
            html += `<div class="chance-item"><div class="tier-name">${tier}</div><div class="odds">1 : ${odds}</div></div>`;
        });
        chanceListDiv.innerHTML = html;
    }

    // ==================== SEARCH POKEMON ====================
    async function searchPokemon() {
        const query = searchInput.value.trim().toLowerCase();
        if (!query) return;
        try {
            const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${query}`);
            if (!res.ok) throw new Error('Not found');
            const data = await res.json();
            const imgUrl = data.sprites.other['official-artwork'].front_default;
            const totalStats = data.stats.reduce((sum, s) => sum + s.base_stat, 0);
            const tierIndex = getTierIndex(totalStats);
            const tier = tiers[tierIndex];
            const name = data.name.toUpperCase();

            // Cek apakah sudah dimiliki
            const key = `${name}|${tier}`;
            const owned = inventoryMap.has(key);
            
            searchImg.src = imgUrl || '';
            searchImg.classList.toggle('not-obtained', !owned);
            searchText.innerHTML = `<span>${name}</span> (TIER ${tier})<br>${owned ? '✅ Dimiliki' : '❌ Belum didapat'}`;
            searchResult.classList.remove('hidden');
        } catch (e) {
            searchText.innerHTML = 'Pokemon tidak ditemukan';
            searchImg.src = '';
            searchResult.classList.remove('hidden');
        }
    }

    // ==================== SPIN DENGAN CHANCE ====================
    async function spinPokemon() {
        try {
            // hitung tier berdasarkan chance
            const oddsList = tiers.map((_, idx) => getChanceForTier(idx));
            const totalOdds = oddsList.reduce((acc, o) => acc + 1/o, 0); // jumlah 1/odds
            const rand = Math.random() * totalOdds;
            let cumulative = 0;
            let selectedTierIndex = 0;
            for (let i = 0; i < oddsList.length; i++) {
                cumulative += 1 / oddsList[i];
                if (rand <= cumulative) {
                    selectedTierIndex = i;
                    break;
                }
            }

            // Dapatkan pokemon dengan tier mendekati index yang dipilih
            let found = false;
            let attempts = 0;
            while (!found && attempts < 30) {
                const randomId = Math.floor(Math.random() * 898) + 1;
                const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${randomId}`);
                if (!res.ok) continue;
                const data = await res.json();
                const totalStats = data.stats.reduce((sum, s) => sum + s.base_stat, 0);
                const tierIdx = getTierIndex(totalStats);
                if (tierIdx === selectedTierIndex) {
                    const imgUrl = data.sprites.other['official-artwork'].front_default;
                    if (!imgUrl) continue;
                    img.src = imgUrl;
                    bgImg.src = imgUrl;
                    nameEl.textContent = data.name.toUpperCase();
                    const tier = tiers[tierIdx];
                    tierEl.textContent = tier;
                    currentTier = tier;
                    const power = tierIdx / (tiers.length - 1);
                    currentPower = power;
                    applyCrazyEffects(power, tier);
                    createParticles(power);
                    addToInventory({
                        name: data.name.toUpperCase(),
                        tier: tier,
                        tierIndex: tierIdx,
                        imgUrl: imgUrl
                    });
                    found = true;
                    break;
                }
                attempts++;
            }
            if (!found) {
                // fallback random
                const randomId = Math.floor(Math.random() * 898) + 1;
                const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${randomId}`);
                const data = await res.json();
                const imgUrl = data.sprites.other['official-artwork'].front_default;
                img.src = imgUrl;
                bgImg.src = imgUrl;
                nameEl.textContent = data.name.toUpperCase();
                const totalStats = data.stats.reduce((sum, s) => sum + s.base_stat, 0);
                const tierIdx = getTierIndex(totalStats);
                const tier = tiers[tierIdx];
                tierEl.textContent = tier;
                currentTier = tier;
                const power = tierIdx / (tiers.length - 1);
                currentPower = power;
                applyCrazyEffects(power, tier);
                createParticles(power);
                addToInventory({
                    name: data.name.toUpperCase(),
                    tier: tier,
                    tierIndex: tierIdx,
                    imgUrl: imgUrl
                });
            }
        } catch (error) {
            console.error('Gagal spin', error);
        }
    }

    // ==================== EFEK VISUAL ====================
    function applyCrazyEffects(power, tierStr) {
        const baseHue = (power * 1080) % 360;
        if (power < 0.15) card.style.background = 'linear-gradient(145deg, #1a1a1a, #0a0a0a)';
        else if (power < 0.3) card.style.background = `radial-gradient(circle at 30% 40%, #2a2a2a, #111)`;
        else if (power < 0.5) card.style.background = `radial-gradient(circle at 70% 20%, hsl(${baseHue},80%,30%), hsl(${baseHue+60},80%,15%))`;
        else if (power < 0.75) card.style.background = `repeating-radial-gradient(circle at 30% 50%, hsl(${baseHue},100%,60%), hsl(${baseHue+180},100%,50%) 40px, black 80px)`;
        else card.style.background = `conic-gradient(from ${baseHue}deg, hsl(${baseHue},100%,70%), hsl(${baseHue+90},100%,60%), hsl(${baseHue+180},100%,70%), magenta, cyan, gold, hsl(${baseHue},100%,70%))`;

        if (power < 0.15) card.style.boxShadow = '0 0 20px rgba(100,100,100,0.3), inset 0 0 30px #222';
        else if (power < 0.3) card.style.boxShadow = `0 0 30px hsl(${baseHue}, 60%, 40%), 0 0 60px hsl(${baseHue}, 70%, 30%)`;
        else if (power < 0.5) card.style.boxShadow = `0 0 60px hsl(${baseHue},90%,60%), 0 0 120px hsl(${baseHue+120},90%,50%), 0 0 200px magenta`;
        else if (power < 0.75) card.style.boxShadow = `0 0 100px gold, 0 0 200px cyan, 0 0 300px magenta, 0 0 400px white`;
        else card.style.boxShadow = `0 0 150px gold, 0 0 300px cyan, 0 0 500px magenta, 0 0 700px white, 0 0 1000px ${tierStr === 'MAX' ? 'red' : 'blue'}`;

        tierEl.style.color = `hsl(${baseHue}, 100%, 75%)`;
        tierEl.style.textShadow = `0 0 30px hsl(${baseHue},100%,60%), 0 0 60px hsl(${baseHue+120},100%,60%), 0 0 90px magenta, 0 0 120px cyan, 0 0 150px gold`;
        tierEl.style.fontSize = (power > 0.9) ? '5.5rem' : '4rem';

        auraMain.style.width = (400 + power * 1500) + 'px';
        auraMain.style.height = (400 + power * 1500) + 'px';
        auraMain.style.background = `radial-gradient(circle, hsl(${baseHue},100%,70%) 0%, hsl(${baseHue+120},100%,60%) 40%, transparent 80%)`;
        auraMain.style.filter = `blur(${90 + power*250}px)`;
        auraMain.style.opacity = 0.5 + power * 1.2;
        auraMain.style.mixBlendMode = power > 0.8 ? 'difference' : 'screen';

        auraSec.style.width = (600 + power * 2000) + 'px';
        auraSec.style.height = (600 + power * 2000) + 'px';
        auraSec.style.background = `radial-gradient(circle, hsl(${baseHue+180},100%,70%) 0%, hsl(${baseHue-90},100%,60%) 30%, transparent 70%)`;
        auraSec.style.filter = `blur(${120 + power*300}px)`;
        auraSec.style.opacity = 0.3 + power * 1.0;

        let imgFilter = `drop-shadow(0 0 ${20+power*150}px hsl(${baseHue},100%,70%)) brightness(${0.9 + power*1.2}) contrast(${1 + power*1.8}) saturate(${1 + power*3})`;
        if (power > 0.6) imgFilter += ` hue-rotate(${Math.sin(Date.now()/200)*30}deg)`;
        if (power > 0.85) imgFilter += ` invert(${Math.sin(Date.now()/300)*0.2})`;
        img.style.filter = imgFilter;
        img.style.transform = `scale(${1 + power*0.5}) rotate(${power*15*Math.sin(Date.now()/500)}deg)`;

        bgImg.style.opacity = 0.15 + power * 1.2;
        bgImg.style.filter = `blur(${20 - power*12}px) brightness(${1 + power*3}) drop-shadow(0 0 ${100+power*400}px hsl(${baseHue},100%,70%))`;
        bgImg.style.transform = `scale(${1 + power*1.2}) rotate(${power*45}deg)`;

        if (power > 0.5) {
            glitchRGB.style.opacity = 0.2 + (power-0.5)*1.2;
            glitchScan.style.opacity = 0.1 + (power-0.5)*0.8;
            glitchRGB.style.background = `repeating-linear-gradient(90deg, rgba(255,0,0,${0.2+power*0.5}) 0px, rgba(0,255,0,${0.2+power*0.5}) 3px, rgba(0,0,255,${0.2+power*0.5}) 6px, transparent 9px)`;
        } else {
            glitchRGB.style.opacity = 0;
            glitchScan.style.opacity = 0;
        }

        nameEl.style.background = `rgba(0,0,0,${0.3+power*0.5})`;
        nameEl.style.backdropFilter = `blur(${5+power*20}px)`;
        nameEl.style.borderColor = `hsl(${baseHue},100%,70%)`;
        nameEl.style.textShadow = `0 0 20px black, 0 0 40px hsl(${baseHue},100%,70%), 0 0 80px magenta`;
    }

    // ==================== PARTIKEL ====================
    const canvas = document.getElementById('particles');
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    let particles = [];
    let particleHue = 0;

    function createParticles(power) {
        currentPower = power;
        particleHue = (power * 1080) % 360;
        particles = [];
        const count = Math.floor(200 + power * 1200);
        for (let i = 0; i < count; i++) {
            particles.push({
                x: canvas.width/2 + (Math.random()-0.5) * 1400,
                y: canvas.height/2 + (Math.random()-0.5) * 1400,
                vx: (Math.random()-0.5) * (2 + power * 20),
                vy: (Math.random()-0.5) * (2 + power * 20),
                size: Math.random() * 1.5 + 0.3,
                life: 100 + Math.random() * 200 * (1 + power),
                color: `hsla(${(particleHue + (Math.random()-0.5)*40 + 360) % 360}, 100%, 70%, 0.8)`
            });
        }
    }

    function animateParticles() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        if (particles.length === 0) { requestAnimationFrame(animateParticles); return; }
        particles.forEach((p, idx) => {
            p.x += p.vx; p.y += p.vy;
            p.life -= 0.5 + currentPower * 2;
            if (currentPower > 0.6) {
                p.vx += Math.sin(Date.now()/400 + idx) * 0.1 * currentPower;
                p.vy += Math.cos(Date.now()/500 + idx) * 0.1 * currentPower;
            }
            if (p.x < 0 || p.x > canvas.width) p.vx *= -0.8;
            if (p.y < 0 || p.y > canvas.height) p.vy *= -0.8;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI*2);
            ctx.fillStyle = p.color;
            ctx.shadowColor = `hsl(${particleHue}, 100%, 70%)`;
            ctx.shadowBlur = 4 + 6 * currentPower;
            ctx.fill();
        });
        if (Math.random() < 0.2 + currentPower * 0.6 && particles.length < 300 + currentPower * 1500) {
            particles.push({
                x: canvas.width/2 + (Math.random()-0.5) * 1600,
                y: canvas.height/2 + (Math.random()-0.5) * 1600,
                vx: (Math.random()-0.5) * (1.5 + currentPower*18),
                vy: (Math.random()-0.5) * (1.5 + currentPower*18),
                size: Math.random() * 1.8 + 0.3,
                life: 100 + Math.random() * 200,
                color: `hsla(${(particleHue + (Math.random()-0.5)*40 + 360) % 360}, 100%, 70%, 0.8)`
            });
        }
        particles = particles.filter(p => p.life > 0);
        requestAnimationFrame(animateParticles);
    }
    animateParticles();

    // ==================== INIT ====================
    loadInventory();
    renderInventory();
    renderChanceList();

    // ==================== EVENT ====================
    spinBtn.addEventListener('click', spinPokemon);

    inventoryBtn.addEventListener('click', () => {
        renderInventory();
        inventoryPage.classList.add('open');
    });
    closeInventory.addEventListener('click', () => {
        inventoryPage.classList.remove('open');
    });

    infoBtn.addEventListener('click', () => {
        renderChanceList();
        infoPage.classList.add('open');
    });
    closeInfo.addEventListener('click', () => {
        infoPage.classList.remove('open');
    });

    searchBtn.addEventListener('click', searchPokemon);
    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') searchPokemon();
    });

    let autoInterval = null;
    autoSpinBtn.addEventListener('click', () => {
        if (autoInterval) {
            clearInterval(autoInterval);
            autoInterval = null;
            autoSpinBtn.innerHTML = '<i class="fas fa-bolt"></i> AUTO';
        } else {
            spinPokemon();
            autoInterval = setInterval(spinPokemon, 3000);
            autoSpinBtn.innerHTML = '<i class="fas fa-stop-circle"></i> STOP';
        }
    });

    // 3D tilt
    document.addEventListener('mousemove', (e) => {
        const cx = window.innerWidth / 2;
        const cy = window.innerHeight / 2;
        const rx = (cy - e.clientY) / 14;
        const ry = (e.clientX - cx) / 14;
        const powerFactor = 1 + (currentPower || 0) * 2.2;
        container.style.transform = `rotateX(${rx * powerFactor}deg) rotateY(${ry * powerFactor}deg) scale3d(${1 + currentPower*0.1}, ${1 + currentPower*0.1}, 1)`;
    });
    document.addEventListener('mouseleave', () => {
        container.style.transform = 'rotateX(0deg) rotateY(0deg) scale3d(1,1,1)';
    });

    window.addEventListener('resize', () => {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        createParticles(currentPower);
    });

    function updateParticleHue() {
        if (particles.length > 0) {
            particleHue = (currentPower * 1080 + Date.now() / 100) % 360;
        }
        requestAnimationFrame(updateParticleHue);
    }
    updateParticleHue();
})();
