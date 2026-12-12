// ============================================================================
// MY SUPER MOD - Complete Sandboxels Expansion (v3 - Direct Toolbar & GodRay Fix)
// ============================================================================

window.carDir = 1; // 1 = right, -1 = left
window.wormholeA = null;
window.wormholeB = null;
window.wormholeNext = "A";

document.addEventListener("keydown", function(e) {
    if (e.key === "ArrowLeft") {
        window.carDir = -1;
    } else if (e.key === "ArrowRight") {
        window.carDir = 1;
    }
});

function getNeighbors(x, y) {
    const list = [];
    for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
            if (dx === 0 && dy === 0) continue;
            const nx = x + dx;
            const ny = y + dy;
            if (!isEmpty(nx, ny, true) && pixelMap[nx] && pixelMap[nx][ny]) {
                list.push(pixelMap[nx][ny]);
            }
        }
    }
    return list;
}

function triggerWhiteLightApocalypse(cx, cy) {
    for (let dx = -12; dx <= 12; dx++) {
        for (let dy = -12; dy <= 12; dy++) {
            const nx = cx + dx;
            const ny = cy + dy;
            if (nx >= 1 && nx < width - 1 && ny >= 1 && ny < height - 1) {
                if (isEmpty(nx, ny)) {
                    createPixel("flash", nx, ny);
                } else if (pixelMap[nx][ny]) {
                    pixelMap[nx][ny].color = "#ffffff";
                }
            }
        }
    }
    for (let x = 1; x < width - 1; x++) {
        for (let y = 1; y < height - 1; y++) {
            if (!isEmpty(x, y) && pixelMap[x][y]) {
                const p = pixelMap[x][y];
                if (p.element === "water" || p.element === "salt_water" || p.element === "dirty_water" || p.element === "sugar_water") {
                    changePixel(p, "steam");
                } else if (elements[p.element] && (elements[p.element].burn || elements[p.element].category === "life" || p.element === "wood" || p.element === "plant" || p.element === "grass" || p.element === "HeadMushroom" || p.element === "MushroomSpore")) {
                    p.burning = true;
                    p.burnStart = pixelTicks;
                }
            }
        }
    }
}

// ------------------------------------------------------------------------
// 1. MEDICAL & CURE FIXES: HealingSerum, Antidote, Vaccine
// ------------------------------------------------------------------------
const contagiousList = [
    "virus", "plague", "infection", "MushroomSpore", "HeadMushroom",
    "MagicfiedVirus", "MushroomPod", "spore_cloud"
];

elements.HealingSerum = {
    color: ["#4dffb8", "#00e68a", "#80ffd4"],
    behavior: behaviors.LIQUID,
    category: "liquids",
    state: "liquid",
    density: 1020,
    desc: "Heals humans and creatures from burns, wounds, and standard infections without stretching them.",
    tick: function(pixel) {
        const neighbors = getNeighbors(pixel.x, pixel.y);
        let used = false;
        for (let n of neighbors) {
            if (n.infected || n.element === "HeadMushroom") {
                n.infected = false;
                n.mushroomHost = false;
                if (n.element === "HeadMushroom") {
                    changePixel(n, "head");
                } else if (n.element === "body" || n.element === "head") {
                    n.color = pixelColorPick(n, n.element === "head" ? "#f5cba7" : "#3498db");
                }
                used = true;
            }
            if (n.burning) {
                n.burning = false;
                used = true;
            }
            if (n.element === "body" || n.element === "head" || (elements[n.element] && elements[n.element].category === "life")) {
                if (n.temp > 40) n.temp = 37;
                if (n.hp !== undefined && n.hp < 100) {
                    n.hp = 100;
                    used = true;
                }
            }
            if (contagiousList.includes(n.element)) {
                deletePixel(n.x, n.y);
                used = true;
            }
        }
        if (used) deletePixel(pixel.x, pixel.y);
    }
};

elements.Antidote = {
    color: ["#33ccff", "#0099ff", "#99e6ff"],
    behavior: behaviors.LIQUID,
    category: "liquids",
    state: "liquid",
    density: 1010,
    desc: "Completely neutralizes viruses, plagues, and mushroom spores on contact.",
    tick: function(pixel) {
        const neighbors = getNeighbors(pixel.x, pixel.y);
        let used = false;
        for (let n of neighbors) {
            if (contagiousList.includes(n.element)) {
                changePixel(n, "steam");
                used = true;
            } else if (n.infected || n.mushroomHost) {
                n.infected = false;
                n.mushroomHost = false;
                if (n.element === "body" || n.element === "head") {
                    n.color = pixelColorPick(n, n.element === "head" ? "#f5cba7" : "#2ecc71");
                }
                used = true;
            }
        }
        if (used) deletePixel(pixel.x, pixel.y);
    }
};

elements.Vaccine = {
    color: ["#e6f7ff", "#b3e0ff", "#ffffff"],
    behavior: behaviors.LIQUID,
    category: "liquids",
    state: "liquid",
    density: 1005,
    desc: "Immunizes humans and life forms permanently. Any virus touching an immunized host turns into ash.",
    tick: function(pixel) {
        const neighbors = getNeighbors(pixel.x, pixel.y);
        let used = false;
        for (let n of neighbors) {
            if (n.element === "body" || n.element === "head" || (elements[n.element] && elements[n.element].category === "life")) {
                if (!n.immune) {
                    n.immune = true;
                    n.infected = false;
                    n.mushroomHost = false;
                    n.color = pixelColorPick(n, n.element === "head" ? "#fae5d3" : "#5dade2");
                    used = true;
                }
            } else if (contagiousList.includes(n.element)) {
                changePixel(n, "ash");
                used = true;
            }
        }
        if (used) deletePixel(pixel.x, pixel.y);
    }
};

// ------------------------------------------------------------------------
// 2. PARASITIC MUSHROOM SPORES & HEAD MUSHROOMS
// ------------------------------------------------------------------------
elements.MushroomPod = {
    color: ["#7d3c98", "#5b2c6f", "#a569bd"],
    behavior: behaviors.STURDY,
    category: "life",
    state: "solid",
    density: 1400,
    burn: 40,
    desc: "Pulses and releases parasitic mushroom spores that hijack humans and creatures.",
    tick: function(pixel) {
        if (Math.random() < 0.08) {
            const dx = Math.floor(Math.random() * 3) - 1;
            const dy = Math.floor(Math.random() * 3) - 1;
            if (isEmpty(pixel.x + dx, pixel.y + dy)) {
                createPixel("MushroomSpore", pixel.x + dx, pixel.y + dy);
            }
        }
    }
};

elements.MushroomSpore = {
    color: ["#bb8fce", "#d2b4de", "#8e44ad"],
    behavior: behaviors.GAS,
    category: "life",
    state: "gas",
    density: 0.8,
    burn: 60,
    desc: "Airborne fungal spores that infect humans and grow mushrooms out of their heads.",
    tick: function(pixel) {
        const neighbors = getNeighbors(pixel.x, pixel.y);
        for (let n of neighbors) {
            if (n.immune) {
                changePixel(pixel, "ash");
                return;
            }
            if ((n.element === "head" || n.element === "body" || (elements[n.element] && elements[n.element].category === "life" && !contagiousList.includes(n.element))) && !n.cosmicAscendant) {
                n.infected = true;
                n.mushroomHost = true;
                n.color = "#8e7cc3";
                if (n.element === "head" && isEmpty(n.x, n.y - 1)) {
                    createPixel("HeadMushroom", n.x, n.y - 1);
                }
                deletePixel(pixel.x, pixel.y);
                return;
            }
            if (n.element === "MechShell") {
                changePixel(n, "FungalMech");
                deletePixel(pixel.x, pixel.y);
                return;
            }
        }
        if (Math.random() < 0.005) deletePixel(pixel.x, pixel.y);
    }
};

elements.HeadMushroom = {
    color: ["#9b59b6", "#e056fd", "#6c3483"],
    behavior: behaviors.WALL,
    category: "life",
    state: "solid",
    density: 1100,
    burn: 50,
    desc: "Parasitic mushroom growing from an infected host's head, releasing new spores.",
    tick: function(pixel) {
        if (isEmpty(pixel.x, pixel.y + 1)) {
            if (!tryMove(pixel, pixel.x, pixel.y + 1)) {
                deletePixel(pixel.x, pixel.y);
                return;
            }
        }
        const below = pixelMap[pixel.x] && pixelMap[pixel.x][pixel.y + 1];
        if (below && below.immune) {
            changePixel(pixel, "ash");
            return;
        }
        if (Math.random() < 0.03 && isEmpty(pixel.x, pixel.y - 1)) {
            createPixel("MushroomSpore", pixel.x, pixel.y - 1);
        }
    }
};

// ------------------------------------------------------------------------
// 3. MECH SHELL, FUNGAL MECH & MAGIC UPGRADE
// ------------------------------------------------------------------------
elements.MechShell = {
    color: ["#566573", "#808b96", "#2c3e50"],
    behavior: behaviors.POWDER,
    category: "machines",
    state: "solid",
    density: 7800,
    conduct: 1,
    desc: "Heavy armored Mech Shell. Can be piloted by humans, hijacked by spores, or upgraded with MagicUpgrade.",
    tick: function(pixel) {
        pixel.idleTicks = (pixel.idleTicks || 0) + 1;
        const neighbors = getNeighbors(pixel.x, pixel.y);
        for (let n of neighbors) {
            if (n.element === "body" || n.element === "head") {
                pixel.idleTicks = 0;
                if (n.mushroomHost || n.infected) {
                    changePixel(pixel, "FungalMech");
Usa el código con precaución.
return;
} else {
changePixel(pixel, "PilotedMech");
return;
}
}
}
if (pixel.idleTicks > 900) {
changePixel(pixel, "RustyMech");
}
}
};
elements.PilotedMech = {
color: ["#2980b9", "#3498db", "#1f618d"],
behavior: behaviors.POWDER,
category: "machines",
state: "solid",
density: 8000,
desc: "Piloted Boss Mech that patrols and blasts nearby threats.",
tick: function(pixel) {
const dir = Math.random() < 0.5 ? -1 : 1;
if (Math.random() < 0.2) tryMove(pixel, pixel.x + dir, pixel.y);
if (Math.random() < 0.05 && isEmpty(pixel.x + dir, pixel.y - 1)) {
createPixel("fire", pixel.x + dir, pixel.y - 1);
}
}
};
elements.FungalMech = {
color: ["#6c3483", "#8e44ad", "#4a235a"],
behavior: behaviors.POWDER,
category: "machines",
state: "solid",
density: 7900,
desc: "Mech Shell hijacked by parasitic mushrooms.",
tick: function(pixel) {
const dir = Math.random() < 0.5 ? -1 : 1;
if (Math.random() < 0.25) tryMove(pixel, pixel.x + dir, pixel.y);
if (Math.random() < 0.06 && isEmpty(pixel.x, pixel.y - 1)) {
createPixel("MushroomSpore", pixel.x, pixel.y - 1);
}
}
};
elements.MagicMech = {
color: ["#f1c40f", "#9b59b6", "#e8daef"],
behavior: behaviors.POWDER,
category: "machines",
state: "solid",
density: 8200,
desc: "Arcane Boss Mech upgraded by MagicUpgrade!",
tick: function(pixel) {
const dir = Math.random() < 0.5 ? -1 : 1;
if (Math.random() < 0.3) tryMove(pixel, pixel.x + dir, pixel.y);
if (Math.random() < 0.08 && isEmpty(pixel.x + dir, pixel.y - 1)) {
createPixel("lightning", pixel.x + dir, pixel.y - 1);
}
}
};
elements.MagicUpgrade = {
color: ["#ff00ff", "#cc33ff", "#ffff66"],
behavior: behaviors.ENERGY,
category: "energy",
state: "gas",
density: 0.1,
desc: "Arcane magic energy. Upgrades Mechs, mutates Mushroom hosts, and turns Virus into MagicfiedVirus.",
tick: function(pixel) {
const neighbors = getNeighbors(pixel.x, pixel.y);
for (let n of neighbors) {
if (n.element === "MechShell" || n.element === "PilotedMech") {
changePixel(n, "MagicMech");
} else if (n.element === "virus") {
changePixel(n, "MagicfiedVirus");
} else if (n.element === "HeadMushroom") {
n.color = "#ff00ff";
if (isEmpty(n.x, n.y - 1)) createPixel("MushroomSpore", n.x, n.y - 1);
}
}
if (Math.random() < 0.25) deletePixel(pixel.x, pixel.y);
}
};
// ------------------------------------------------------------------------
// 4. COSMIC SUPERCHARGE RAY & COSMIC ASCENDANT HUMANS
// ------------------------------------------------------------------------
elements.CosmicRay = {
color: ["#1a0033", "#6600cc", "#ff66ff", "#ffffff"],
behavior: behaviors.ENERGY,
category: "energy",
state: "gas",
density: 0.1,
desc: "Supercharges anything into a Cosmic element with mystery powers. Turns humans into near-unstoppable elemental demigods.",
tick: function(pixel) {
const neighbors = getNeighbors(pixel.x, pixel.y);
for (let n of neighbors) {
if (n.element === "CosmicRay" || n.element === "GoldenCosmicVirus") continue;
if (n.element === "head" || n.element === "body") {
changePixel(n, "CosmicHuman");
} else if (!n.cosmicCharged && n.element !== "CosmicHuman") {
n.cosmicCharged = true;
n.cosmicPower = Math.floor(Math.random() * 4);
n.color = "#1b0036";
}
}
if (Math.random() < 0.3) deletePixel(pixel.x, pixel.y);
}
};
elements.CosmicHuman = {
color: ["#0d001a", "#4b0082", "#ff00ff", "#00ffff"],
behavior: behaviors.POWDER,
category: "life",
state: "solid",
density: 1200,
tempHigh: 99999,
tempLow: -273,
desc: "Near-unstoppable Cosmic Ascendant Human that controls every element. Only GoldenCosmicVirus can slowly dissolve them.",
tick: function(pixel) {
const stars = ["#0d001a", "#240046", "#e0aaff", "#ffffff"];
pixel.color = stars[Math.floor(Math.random() * stars.length)];
pixel.burning = false;
pixel.infected = false;
if (Math.random() < 0.4) {
const dx = Math.floor(Math.random() * 3) - 1;
const dy = Math.floor(Math.random() * 3) - 1;
tryMove(pixel, pixel.x + dx, pixel.y + dy);
}
if (Math.random() < 0.12) {
const powers = ["fire", "lightning", "water", "earth", "ice", "plasma", "laser"];
const chosen = powers[Math.floor(Math.random() * powers.length)];
const dx = Math.floor(Math.random() * 3) - 1;
const dy = Math.floor(Math.random() * 3) - 1;
if (isEmpty(pixel.x + dx, pixel.y + dy)) {
createPixel(chosen, pixel.x + dx, pixel.y + dy);
}
}
}
};
// ------------------------------------------------------------------------
// 5. MIDAS TOUCH, MAGICFIED VIRUS & GOLDEN COSMIC-CON VIRUS
// ------------------------------------------------------------------------
elements.MidasTouch = {
color: ["#ffd700", "#ffea00", "#daa520"],
behavior: behaviors.ENERGY,
category: "energy",
state: "gas",
density: 0.1,
desc: "Turns normal materials into solid gold. When mixed with MagicfiedVirus, creates GoldenCosmicVirus!",
tick: function(pixel) {
const neighbors = getNeighbors(pixel.x, pixel.y);
for (let n of neighbors) {
if (n.element === "MagicfiedVirus") {
changePixel(n, "GoldenCosmicVirus");
deletePixel(pixel.x, pixel.y);
return;
} else if (n.element !== "MidasTouch" && n.element !== "GoldenCosmicVirus" && n.element !== "CosmicHuman" && n.element !== "gold") {
changePixel(n, "gold");
}
}
if (Math.random() < 0.25) deletePixel(pixel.x, pixel.y);
}
};
elements.MagicfiedVirus = {
color: ["#ff33cc", "#cc00ff", "#ff99ff"],
behavior: behaviors.POWDER,
category: "life",
state: "solid",
density: 900,
desc: "A virus mutated by MagicUpgrade. Mix with MidasTouch to forge GoldenCosmicVirus.",
tick: function(pixel) {
const neighbors = getNeighbors(pixel.x, pixel.y);
for (let n of neighbors) {
if (n.immune) {
changePixel(pixel, "ash");
return;
}
if (n.element === "MidasTouch") {
changePixel(pixel, "GoldenCosmicVirus");
return;
}
if (n.element === "virus" && Math.random() < 0.1) {
changePixel(n, "MagicfiedVirus");
}
}
}
};
elements.GoldenCosmicVirus = {
color: ["#ffd700", "#fff066", "#d4af37", "#ffaa00"],
behavior: behaviors.LIQUID,
category: "special",
state: "liquid",
density: 1150,
desc: "Created by mixing MidasTouch + MagicfiedVirus. Slowly turns everything it touches into rising GoldenGas—the ONLY thing that can stop a CosmicHuman.",
tick: function(pixel) {
const neighbors = getNeighbors(pixel.x, pixel.y);
for (let n of neighbors) {
if (n.element === "GoldenCosmicVirus" || n.element === "GoldenGas") continue;
n.dissolveProgress = (n.dissolveProgress || 0) + 1;
n.color = "#ffd700";
const threshold = (n.element === "CosmicHuman") ? 180 : 45;
if (n.dissolveProgress >= threshold) {
changePixel(n, "GoldenGas");
}
}
}
};
elements.GoldenGas = {
color: ["#ffe066", "#fff5cc", "#ffd700"],
behavior: behaviors.GAS,
category: "gases",
state: "gas",
density: 0.4,
desc: "Rising golden vapor left behind by GoldenCosmicVirus.",
tick: function(pixel) {
if (Math.random() < 0.025) {
deletePixel(pixel.x, pixel.y);
}
}
};
// ------------------------------------------------------------------------
// 6. WORMHOLE (Invisible Link + Violent Overlap Singularity Shredder)
// ------------------------------------------------------------------------
elements.Wormhole = {
color: ["#6a0dad", "#9b30ff", "#3b0066"],
behavior: behaviors.WALL,
category: "special",
state: "solid",
density: 9999,
desc: "Place two Wormholes to link them invisibly. Place them directly on top of each other to create a violent singularity that shreds anything inside!",
onPlace: function(pixel) {
if (window.wormholeNext === "A" || !window.wormholeA || isEmpty(window.wormholeA.x, window.wormholeA.y)) {
window.wormholeA = pixel;
pixel.side = "A";
window.wormholeNext = "B";
} else {
window.wormholeB = pixel;
pixel.side = "B";
window.wormholeNext = "A";
}
},
tick: function(pixel) {
const A = window.wormholeA;
const B = window.wormholeB;
if (!A || !B || isEmpty(A.x, A.y) || isEmpty(B.x, B.y)) return;
const dist = Math.hypot(A.x - B.x, A.y - B.y);
const isOverlapping = dist <= 3;
const neighbors = getNeighbors(pixel.x, pixel.y);
for (let n of neighbors) {
if (n.element === "Wormhole") continue;
if (isOverlapping) {
n.singularityStress = (n.singularityStress || 0) + 1;
const jx = pixel.x + (Math.floor(Math.random() * 5) - 2);
const jy = pixel.y + (Math.floor(Math.random() * 5) - 2);
tryMove(n, jx, jy);
if (n.singularityStress > 50) {
changePixel(n, Math.random() < 0.5 ? "dust" : "explosion");
}
} else {
if (n.tpCooldown && pixelTicks - n.tpCooldown < 15) continue;
const target = (pixel === A) ? B : A;
const exitX = target.x + (Math.floor(Math.random() * 3) - 1);
const exitY = target.y + 1;
if (isEmpty(exitX, exitY)) {
movePixel(n, exitX, exitY);
n.tpCooldown = pixelTicks;
}
}
}
}
};
// ------------------------------------------------------------------------
// 7. TIME MACHINE (Disappears into Light, Reappears Later)
// ------------------------------------------------------------------------
elements.TimeMachine = {
color: ["#00ffff", "#008080", "#e0ffff"],
behavior: behaviors.WALL,
category: "machines",
state: "solid",
density: 9000,
desc: "Absorbs anything touching it in a burst of light and brings it back out after a long time delay.",
tick: function(pixel) {
if (!pixel.storedQueue) pixel.storedQueue = [];
const neighbors = getNeighbors(pixel.x, pixel.y);
for (let n of neighbors) {
if (n.element === "TimeMachine" || n.element === "flash") continue;
pixel.storedQueue.push({
element: n.element,
color: n.color,
returnTick: pixelTicks + 1800
});
changePixel(n, "flash");
}
for (let i = pixel.storedQueue.length - 1; i >= 0; i--) {
const item = pixel.storedQueue[i];
if (pixelTicks >= item.returnTick) {
const outY = pixel.y - 1;
if (isEmpty(pixel.x, outY)) {
createPixel(item.element, pixel.x, outY);
if (pixelMap[pixel.x][outY]) {
pixelMap[pixel.x][outY].color = item.color;
}
if (isEmpty(pixel.x - 1, outY)) createPixel("flash", pixel.x - 1, outY);
if (isEmpty(pixel.x + 1, outY)) createPixel("flash", pixel.x + 1, outY);
pixel.storedQueue.splice(i, 1);
}
}
}
}
};
// ------------------------------------------------------------------------
// 8. LIQUID-POWERED VOLCANO (Multiplies Any Liquid Poured Inside)
// ------------------------------------------------------------------------
elements.LiquidVolcano = {
color: ["#4a2c2a", "#6e2c00", "#3e2723"],
behavior: behaviors.WALL,
category: "land",
state: "solid",
density: 5000,
desc: "Pour any liquid into this volcano—it stores, multiplies, and erupts huge amounts of that exact liquid!",
tick: function(pixel) {
if (!pixel.storedLiquid) pixel.storedLiquid = null;
if (!pixel.charge) pixel.charge = 0;
const neighbors = getNeighbors(pixel.x, pixel.y);
for (let n of neighbors) {
if (elements[n.element] && elements[n.element].state === "liquid") {
pixel.storedLiquid = n.element;
pixel.charge += 6;
deletePixel(n.x, n.y);
}
}
if (pixel.storedLiquid && pixel.charge > 0 && Math.random() < 0.25) {
const ex = pixel.x + (Math.floor(Math.random() * 3) - 1);
const ey = pixel.y - 1;
if (isEmpty(ex, ey)) {
createPixel(pixel.storedLiquid, ex, ey);
pixel.charge--;
if (pixel.charge <= 0) pixel.storedLiquid = null;
}
}
}
};
// ------------------------------------------------------------------------
// 9. ARROW-KEY CAR (Moves Left/Right & Flips Direction)
// ------------------------------------------------------------------------
elements.Car = {
color: ["#e74c3c", "#c0392b", "#f1c40f"],
behavior: behaviors.POWDER,
category: "machines",
state: "solid",
density: 3500,
desc: "Use the Left and Right Arrow keys to drive the car and flip its facing direction.",
tick: function(pixel) {
pixel.idleTicks = (pixel.idleTicks || 0) + 1;
const dir = window.carDir || 1;
pixel.color = dir === 1 ? "#e74c3c" : "#ff6b6b";
if (Math.random() < 0.35) {
if (tryMove(pixel, pixel.x + dir, pixel.y)) {
pixel.idleTicks = 0;
} else if (tryMove(pixel, pixel.x + dir, pixel.y - 1)) {
pixel.idleTicks = 0;
}
}
if (pixel.idleTicks > 900) {
changePixel(pixel, "RustyMech");
}
}
};
// ------------------------------------------------------------------------
// 10. RUST & PLANT OVERGROWTH FOR UNTOUCHED METAL / DEAD MATTER
// ------------------------------------------------------------------------
elements.RustyMech = {
color: ["#a04000", "#784212", "#2e7d32"],
behavior: behaviors.POWDER,
category: "land",
state: "solid",
density: 4500,
desc: "Rusted metal overgrown with wild moss and plants after sitting untouched.",
tick: function(pixel) {
if (Math.random() < 0.01 && isEmpty(pixel.x, pixel.y - 1)) {
createPixel("plant", pixel.x, pixel.y - 1);
}
}
};
const decayTargets = ["iron", "steel", "copper", "metal_scrap", "meat", "rotten_meat", "bone"];
decayTargets.forEach(elName => {
if (elements[elName]) {
const origTick = elements[elName].tick;
elements[elName].tick = function(pixel) {
if (origTick) origTick(pixel);
pixel.idleTicks = (pixel.idleTicks || 0) + 1;
if (pixel.idleTicks > 1200 && Math.random() < 0.005) {
if (elName === "meat" || elName === "rotten_meat" || elName === "bone") {
changePixel(pixel, "dirt");
} else {
changePixel(pixel, "rust");
}
if (isEmpty(pixel.x, pixel.y - 1)) {
createPixel("grass", pixel.x, pixel.y - 1);
}
}
};
}
});
// ------------------------------------------------------------------------
// 11. CRACKING RAY (Spawns Creatures OR Blows Up Cloner/Void in White Light!)
// ------------------------------------------------------------------------
elements.CrackingRay = {
color: ["#ff9900", "#ffcc00", "#ffffff"],
behavior: behaviors.ENERGY,
category: "energy",
state: "gas",
density: 0.1,
desc: "Cracks objects open to release creatures. If used on Cloner or Void, triggers a blinding white-light explosion that evaporates all water and ignites everything else!",
tick: function(pixel) {
const neighbors = getNeighbors(pixel.x, pixel.y);
const creatures = ["ant", "worm", "spider", "bee", "rat", "frog"];
for (let n of neighbors) {
if (n.element === "CrackingRay") continue;
if (n.element === "cloner" || n.element === "void" || n.element === "ecloner") {
n.crackLevel = (n.crackLevel || 0) + 1;
n.color = "#ffffff";
if (n.crackLevel >= 6) {
triggerWhiteLightApocalypse(n.x, n.y);
deletePixel(pixel.x, pixel.y);
return;
}
} else if (elements[n.element] && elements[n.element].state === "solid") {
if (Math.random() < 0.08) {
const critter = creatures[Math.floor(Math.random() * creatures.length)];
changePixel(n, critter);
}
}
}
if (Math.random() < 0.3) deletePixel(pixel.x, pixel.y);
}
};
// ------------------------------------------------------------------------
// 12. GODRAY + TORNADO / HYPER-HURRICANE BOOST
// ------------------------------------------------------------------------
const godRayKeys = ["GodRay", "god_ray"];
godRayKeys.forEach(key => {
if (elements[key]) {
const origGodTick = elements[key].tick;
elements[key].tick = function(pixel) {
if (origGodTick) origGodTick(pixel);
const neighbors = getNeighbors(pixel.x, pixel.y);
for (let n of neighbors) {
if (n.element === "tornado" || n.element === "HyperHurricane") {
n.color = "#fff799";
n.supercharged = true;
n.life = (n.life || 200) + 300;
if (isEmpty(n.x + 1, n.y) && Math.random() < 0.2) {
createPixel(n.element, n.x + 1, n.y);
if (pixelMap[n.x + 1][n.y]) {
pixelMap[n.x + 1][n.y].color = "#fff799";
pixelMap[n.x + 1][n.y].supercharged = true;
}
}
}
}
};
}
});
// ------------------------------------------------------------------------
// 13. GIFT ELEMENT: HYPER-HURRICANE (Massive Weather System)
// ------------------------------------------------------------------------
elements.HyperHurricane = {
color: ["#5dade2", "#85c1e9", "#d6eaf8", "#2e4053"],
behavior: behaviors.GAS,
category: "special",
state: "gas",
density: 0.5,
desc: "A massive, roaring supercell hurricane with swirling wind walls, torrential rain, lightning, and debris lift!",
tick: function(pixel) {
pixel.life = (pixel.life || 650) - 1;
if (pixel.life <= 0) {
deletePixel(pixel.x, pixel.y);
return;
}
const drift = Math.sin(pixelTicks * 0.05) > 0 ? 1 : -1;
if (Math.random() < 0.25) {
tryMove(pixel, pixel.x + drift, pixel.y);
}
if (Math.random() < 0.08 && isEmpty(pixel.x, pixel.y + 2)) {
createPixel(pixel.goldenStorm ? "GoldenCosmicVirus" : "rain", pixel.x, pixel.y + 2);
}
if (Math.random() < 0.02 && isEmpty(pixel.x, pixel.y + 3)) {
createPixel("lightning", pixel.x, pixel.y + 3);
}
const radius = pixel.supercharged ? 8 : 5;
const rx = pixel.x + (Math.floor(Math.random() * (radius * 2 + 1)) - radius);
const ry = pixel.y + (Math.floor(Math.random() * (radius * 2 + 1)) - radius);
if (!isEmpty(rx, ry, true) && pixelMap[rx] && pixelMap[rx][ry]) {
const target = pixelMap[rx][ry];
if (target.element === "GoldenCosmicVirus") {
pixel.goldenStorm = true;
pixel.color = "#ffd700";
}
if (elements[target.element] && (elements[target.element].state === "liquid" || elements[target.element].behavior === behaviors.POWDER)) {
tryMove(target, target.x - drift, target.y - 2);
}
}
}
};
