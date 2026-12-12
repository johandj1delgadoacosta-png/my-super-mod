// ============================================================================
// MY SUPER MOD v4 - Complete Sandboxels Expansion Pack
// Dedicated "MySuperMod" Tab + Full Cross-Element Physics & Alchemy
// ============================================================================

window.msmCarDir = 1;
window.msmWormholeA = null;
window.msmWormholeB = null;
window.msmWormholeTurn = "A";

document.addEventListener("keydown", function(e) {
    if (e.key === "ArrowLeft") window.msmCarDir = -1;
    if (e.key === "ArrowRight") window.msmCarDir = 1;
});

function msmNeighbors(x, y) {
    const out = [];
    for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
            if (dx === 0 && dy === 0) continue;
            const nx = x + dx;
            const ny = y + dy;
            if (!isEmpty(nx, ny, true) && pixelMap[nx] && pixelMap[nx][ny]) {
                out.push(pixelMap[nx][ny]);
            }
        }
    }
    return out;
}

function msmRadiusPixels(cx, cy, r) {
    const out = [];
    for (let dx = -r; dx <= r; dx++) {
        for (let dy = -r; dy <= r; dy++) {
            if (dx === 0 && dy === 0) continue;
            const nx = cx + dx;
            const ny = cy + dy;
            if (!isEmpty(nx, ny, true) && pixelMap[nx] && pixelMap[nx][ny]) {
                out.push(pixelMap[nx][ny]);
            }
        }
    }
    return out;
}

function msmWhiteLightApocalypse(cx, cy) {
    for (let dx = -14; dx <= 14; dx++) {
        for (let dy = -14; dy <= 14; dy++) {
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
    const waterSet = new Set(["water", "salt_water", "dirty_water", "sugar_water", "pool_water", "seltzer"]);
    for (let x = 1; x < width - 1; x++) {
        for (let y = 1; y < height - 1; y++) {
            if (!isEmpty(x, y) && pixelMap[x][y]) {
                const p = pixelMap[x][y];
                if (waterSet.has(p.element)) {
                    changePixel(p, "steam");
                } else if (elements[p.element] && (elements[p.element].burn || elements[p.element].category === "life" || p.element === "wood" || p.element === "plant" || p.element === "grass" || p.element === "HeadMushroom" || p.element === "MushroomSpore" || p.element === "MushroomPod")) {
                    p.burning = true;
                    p.burnStart = pixelTicks;
                }
            }
        }
    }
}

const msmContagions = new Set([
    "virus", "plague", "infection", "MushroomSpore", "HeadMushroom",
    "MagicfiedVirus", "MushroomPod", "spore_cloud", "FungalBrute"
]);

// ============================================================================
// 1. FIXED MEDICAL LIQUIDS: HealingSerum, Antidote, Vaccine
// ============================================================================
elements.HealingSerum = {
    color: ["#4dffb8", "#00e68a", "#80ffd4", "#1abc9c"],
    behavior: behaviors.LIQUID,
    category: "MySuperMod",
    state: "liquid",
    density: 1020,
    desc: "Cures humans and creatures from burns, injuries, and standard infections cleanly without stretching them.",
    tick: function(pixel) {
        let consumed = false;
        const list = msmNeighbors(pixel.x, pixel.y);
        for (let n of list) {
            if (n.infected || n.mushroomHost || n.element === "HeadMushroom") {
                n.infected = false;
                n.mushroomHost = false;
                if (n.element === "HeadMushroom") {
                    deletePixel(n.x, n.y);
                } else if (n.element === "head") {
                    n.color = pixelColorPick(n, "#f5cba7");
                } else if (n.element === "body") {
                    n.color = pixelColorPick(n, "#3498db");
                }
                consumed = true;
            }
            if (n.burning) {
                n.burning = false;
                consumed = true;
            }
            if (n.element === "body" || n.element === "head" || (elements[n.element] && elements[n.element].category === "life")) {
                if (n.temp > 40) n.temp = 37;
                if (n.hp !== undefined && n.hp < 100) {
                    n.hp = 100;
                    consumed = true;
                }
            }
            if (msmContagions.has(n.element)) {
                deletePixel(n.x, n.y);
                consumed = true;
            }
        }
        if (consumed) deletePixel(pixel.x, pixel.y);
    }
};

elements.Antidote = {
    color: ["#33ccff", "#0099ff", "#99e6ff", "#00bfff"],
    behavior: behaviors.LIQUID,
    category: "MySuperMod",
    state: "liquid",
    density: 1010,
    desc: "Completely stops and vaporizes viruses, plagues, and mushroom spores on contact.",
    tick: function(pixel) {
        let consumed = false;
        const list = msmNeighbors(pixel.x, pixel.y);
        for (let n of list) {
            if (msmContagions.has(n.element)) {
                changePixel(n, "steam");
                consumed = true;
            } else if (n.infected || n.mushroomHost) {
                n.infected = false;
                n.mushroomHost = false;
                if (n.element === "head") n.color = pixelColorPick(n, "#f5cba7");
                if (n.element === "body") n.color = pixelColorPick(n, "#2ecc71");
                consumed = true;
            }
        }
        if (consumed) deletePixel(pixel.x, pixel.y);
    }
};

elements.Vaccine = {
    color: ["#e6f7ff", "#b3e0ff", "#ffffff", "#d6eaf8"],
    behavior: behaviors.LIQUID,
    category: "MySuperMod",
    state: "liquid",
    density: 1005,
    desc: "Grants permanent immunity to humans and creatures. Any virus or spore touching them instantly becomes ash.",
    tick: function(pixel) {
        let consumed = false;
        const list = msmNeighbors(pixel.x, pixel.y);
        for (let n of list) {
            if (n.element === "body" || n.element === "head" || (elements[n.element] && elements[n.element].category === "life")) {
                if (!n.immune) {
                    n.immune = true;
                    n.infected = false;
                    n.mushroomHost = false;
                    n.color = pixelColorPick(n, n.element === "head" ? "#fae5d3" : "#5dade2");
                    consumed = true;
                }
            } else if (msmContagions.has(n.element)) {
                changePixel(n, "ash");
                consumed = true;
            }
        }
        if (consumed) deletePixel(pixel.x, pixel.y);
    }
};

// ============================================================================
// 2. PARASITIC MUSHROOM SPORES, HEAD MUSHROOMS & FUNGAL BRUTES
// ============================================================================
elements.MushroomPod = {
    color: ["#7d3c98", "#5b2c6f", "#a569bd", "#6c3483"],
    behavior: behaviors.STURDY,
    category: "MySuperMod",
    state: "solid",
    density: 1400,
    burn: 40,
    desc: "Pulsing fungal hive pod that releases mind-controlling MushroomSpores.",
    tick: function(pixel) {
        if (Math.random() < 0.09) {
            const dx = Math.floor(Math.random() * 3) - 1;
            const dy = Math.floor(Math.random() * 3) - 1;
            if (isEmpty(pixel.x + dx, pixel.y + dy)) {
                createPixel("MushroomSpore", pixel.x + dx, pixel.y + dy);
            }
        }
    }
};

elements.MushroomSpore = {
    color: ["#bb8fce", "#d2b4de", "#8e44ad", "#e8daef"],
    behavior: behaviors.GAS,
    category: "MySuperMod",
    state: "gas",
    density: 0.7,
    burn: 60,
    desc: "Infects humans and creatures, sprouting mushrooms out of their heads and forming a hive swarm.",
    tick: function(pixel) {
        const list = msmNeighbors(pixel.x, pixel.y);
        for (let n of list) {
            if (n.immune) {
                changePixel(pixel, "ash");
                return;
            }
            if ((n.element === "head" || n.element === "body" || (elements[n.element] && elements[n.element].category === "life" && !msmContagions.has(n.element))) && n.element !== "CosmicHuman") {
                n.infected = true;
                n.mushroomHost = true;
                n.color = "#8e7cc3";
                if (n.element === "head" && isEmpty(n.x, n.y - 1)) {
                    createPixel("HeadMushroom", n.x, n.y - 1);
                }
                deletePixel(pixel.x, pixel.y);
                return;
            }
            if (n.element === "MechShell" || n.element === "PilotedMech") {
                changePixel(n, "FungalMech");
                deletePixel(pixel.x, pixel.y);
                return;
            }
        }
        if (Math.random() < 0.004) deletePixel(pixel.x, pixel.y);
    }
};

elements.HeadMushroom = {
    color: ["#9b59b6", "#e056fd", "#6c3483", "#be2edd"],
    behavior: behaviors.WALL,
    category: "MySuperMod",
    state: "solid",
    density: 1100,
    burn: 50,
    desc: "Glowing mushroom growing out of an infected creature's head, spreading spores and steering the host.",
    tick: function(pixel) {
        if (isEmpty(pixel.x, pixel.y + 1)) {
            if (!tryMove(pixel, pixel.x, pixel.y + 1)) {
                deletePixel(pixel.x, pixel.y);
                return;
            }
        }
        const host = pixelMap[pixel.x] && pixelMap[pixel.x][pixel.y + 1];
        if (!host) {
            deletePixel(pixel.x, pixel.y);
            return;
        }
        if (host.immune) {
            changePixel(pixel, "ash");
            return;
        }
        // Hive-mind steering toward nearest Mech or uninfected life
        if (Math.random() < 0.15) {
            const dir = Math.random() < 0.5 ? -1 : 1;
if (tryMove(host, host.x + dir, host.y)) {
tryMove(pixel, host.x, host.y - 1);
}
}
if (Math.random() < 0.035 && isEmpty(pixel.x, pixel.y - 1)) {
createPixel("MushroomSpore", pixel.x, pixel.y - 1);
}
}
};
// ============================================================================
// 3. MECH SHELL, PILOTED MECH, FUNGAL MECH, MAGIC MECH & MAGIC UPGRADE
// ============================================================================
elements.MechShell = {
color: ["#566573", "#808b96", "#2c3e50", "#abb2b9"],
behavior: behaviors.POWDER,
category: "MySuperMod",
state: "solid",
density: 7800,
conduct: 1,
desc: "Armored Mech Shell. Humans can pilot it, MushroomSpores can hijack it, MagicUpgrade empowers it, or it rusts over time.",
tick: function(pixel) {
pixel.idleTicks = (pixel.idleTicks || 0) + 1;
const list = msmNeighbors(pixel.x, pixel.y);
for (let n of list) {
if (n.element === "body" || n.element === "head") {
pixel.idleTicks = 0;
changePixel(pixel, (n.mushroomHost || n.infected) ? "FungalMech" : "PilotedMech");
return;
}
}
if (pixel.idleTicks > 900) changePixel(pixel, "RustyMech");
}
};
elements.PilotedMech = {
color: ["#2980b9", "#3498db", "#1f618d", "#5dade2"],
behavior: behaviors.POWDER,
category: "MySuperMod",
state: "solid",
density: 8000,
desc: "Active Boss Mech piloted by a human. Patrols and fires plasma/fire blasts.",
tick: function(pixel) {
const dir = Math.random() < 0.5 ? -1 : 1;
if (Math.random() < 0.22) tryMove(pixel, pixel.x + dir, pixel.y);
if (Math.random() < 0.06 && isEmpty(pixel.x + dir, pixel.y - 1)) {
createPixel("fire", pixel.x + dir, pixel.y - 1);
}
}
};
elements.FungalMech = {
color: ["#6c3483", "#8e44ad", "#4a235a", "#a569bd"],
behavior: behaviors.POWDER,
category: "MySuperMod",
state: "solid",
density: 7900,
desc: "Mech Shell hijacked by parasitic fungi. Releases clouds of MushroomSpores.",
tick: function(pixel) {
const dir = Math.random() < 0.5 ? -1 : 1;
if (Math.random() < 0.25) tryMove(pixel, pixel.x + dir, pixel.y);
if (Math.random() < 0.07 && isEmpty(pixel.x, pixel.y - 1)) {
createPixel("MushroomSpore", pixel.x, pixel.y - 1);
}
}
};
elements.MagicMech = {
color: ["#f1c40f", "#9b59b6", "#e8daef", "#f39c12"],
behavior: behaviors.POWDER,
category: "MySuperMod",
state: "solid",
density: 8200,
desc: "Arcane Boss Mech upgraded by MagicUpgrade! Unleashes lightning bolts.",
tick: function(pixel) {
const dir = Math.random() < 0.5 ? -1 : 1;
if (Math.random() < 0.3) tryMove(pixel, pixel.x + dir, pixel.y);
if (Math.random() < 0.09 && isEmpty(pixel.x + dir, pixel.y - 1)) {
createPixel("lightning", pixel.x + dir, pixel.y - 1);
}
}
};
elements.MagicUpgrade = {
color: ["#ff00ff", "#cc33ff", "#ffff66", "#e056fd"],
behavior: behaviors.ENERGY,
category: "MySuperMod",
state: "gas",
density: 0.1,
desc: "Arcane upgrade beam. Empowers Mechs, mutates HeadMushrooms, and turns regular virus into MagicfiedVirus.",
tick: function(pixel) {
const list = msmNeighbors(pixel.x, pixel.y);
for (let n of list) {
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
// ============================================================================
// 4. COSMIC SUPERCHARGE RAY & COSMIC ASCENDANT HUMANS
// ============================================================================
elements.CosmicRay = {
color: ["#1a0033", "#6600cc", "#ff66ff", "#ffffff"],
behavior: behaviors.ENERGY,
category: "MySuperMod",
state: "gas",
density: 0.1,
desc: "Supercharges anything into a Cosmic element with mystery abilities. Turns humans into near-unstoppable CosmicHumans!",
tick: function(pixel) {
const list = msmNeighbors(pixel.x, pixel.y);
for (let n of list) {
if (n.element === "CosmicRay" || n.element === "GoldenCosmicVirus" || n.element === "GoldenGas") continue;
if (n.element === "head" || n.element === "body") {
changePixel(n, "CosmicHuman");
} else if (!n.cosmicCharged && n.element !== "CosmicHuman") {
n.cosmicCharged = true;
n.cosmicAbility = Math.floor(Math.random() * 4);
n.color = "#1b0036";
}
if (n.cosmicCharged && Math.random() < 0.08) {
const sparks = ["plasma", "laser", "light", "purple_fire"];
const s = sparks[Math.floor(Math.random() * sparks.length)];
if (elements[s] && isEmpty(n.x, n.y - 1)) createPixel(s, n.x, n.y - 1);
}
}
if (Math.random() < 0.3) deletePixel(pixel.x, pixel.y);
}
};
elements.CosmicHuman = {
color: ["#0d001a", "#4b0082", "#ff00ff", "#00ffff"],
behavior: behaviors.POWDER,
category: "MySuperMod",
state: "solid",
density: 1200,
tempHigh: 99999,
tempLow: -273,
desc: "Near-unstoppable Cosmic Ascendant Human that controls every element. Only GoldenCosmicVirus can slowly dissolve them!",
tick: function(pixel) {
const palette = ["#0d001a", "#240046", "#e0aaff", "#ffffff", "#00ffff"];
pixel.color = palette[Math.floor(Math.random() * palette.length)];
pixel.burning = false;
pixel.infected = false;
if (Math.random() < 0.45) {
const dx = Math.floor(Math.random() * 3) - 1;
const dy = Math.floor(Math.random() * 3) - 1;
tryMove(pixel, pixel.x + dx, pixel.y + dy);
}
if (Math.random() < 0.14) {
const allElements = ["fire", "lightning", "water", "earth", "ice", "plasma", "laser", "lava", "wind"];
const chosen = allElements[Math.floor(Math.random() * allElements.length)];
const dx = Math.floor(Math.random() * 3) - 1;
const dy = Math.floor(Math.random() * 3) - 1;
if (elements[chosen] && isEmpty(pixel.x + dx, pixel.y + dy)) {
createPixel(chosen, pixel.x + dx, pixel.y + dy);
}
}
}
};
// ============================================================================
// 5. MIDAS TOUCH, MAGICFIED VIRUS & GOLDEN COSMIC-CON VIRUS
// ============================================================================
elements.MidasTouch = {
color: ["#ffd700", "#ffea00", "#daa520", "#fff066"],
behavior: behaviors.ENERGY,
category: "MySuperMod",
state: "gas",
density: 0.1,
desc: "Turns normal materials into solid gold. Mix directly with MagicfiedVirus to create GoldenCosmicVirus!",
tick: function(pixel) {
const list = msmNeighbors(pixel.x, pixel.y);
for (let n of list) {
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
color: ["#ff33cc", "#cc00ff", "#ff99ff", "#e056fd"],
behavior: behaviors.POWDER,
category: "MySuperMod",
state: "solid",
density: 900,
desc: "Virus infused with MagicUpgrade. Combine with MidasTouch to forge GoldenCosmicVirus.",
tick: function(pixel) {
const list = msmNeighbors(pixel.x, pixel.y);
for (let n of list) {
if (n.immune) {
changePixel(pixel, "ash");
return;
}
if (n.element === "MidasTouch") {
changePixel(pixel, "GoldenCosmicVirus");
return;
}
if (n.element === "virus" && Math.random() < 0.12) {
changePixel(n, "MagicfiedVirus");
}
}
}
};
elements.GoldenCosmicVirus = {
color: ["#ffd700", "#fff066", "#d4af37", "#ffaa00"],
behavior: behaviors.LIQUID,
category: "MySuperMod",
state: "liquid",
density: 1150,
desc: "MidasTouch + MagicfiedVirus fusion. Slowly converts everything it touches into rising GoldenGas—taking even longer on CosmicHumans.",
tick: function(pixel) {
const list = msmNeighbors(pixel.x, pixel.y);
for (let n of list) {
if (n.element === "GoldenCosmicVirus" || n.element === "GoldenGas") continue;
n.dissolveProgress = (n.dissolveProgress || 0) + 1;
n.color = "#ffd700";
const limit = (n.element === "CosmicHuman") ? 220 : 50;
if (n.dissolveProgress >= limit) {
changePixel(n, "GoldenGas");
}
}
}
};
elements.GoldenGas = {
color: ["#ffe066", "#fff5cc", "#ffd700"],
behavior: behaviors.GAS,
category: "MySuperMod",
state: "gas",
density: 0.35,
desc: "Shimmering golden vapor rising from objects dissolved by GoldenCosmicVirus.",
tick: function(pixel) {
if (Math.random() < 0.02) deletePixel(pixel.x, pixel.y);
}
};
// ============================================================================
// 6. WORMHOLE (Invisible Two-Point Link + Violent Overlap Singularity Shredder)
// ============================================================================
elements.Wormhole = {
color: ["#6a0dad", "#9b30ff", "#3b0066", "#bf55ec"],
behavior: behaviors.WALL,
category: "MySuperMod",
state: "solid",
density: 9999,
desc: "Place two Wormholes to link them invisibly. Place them directly on top of each other to create a violent singularity that shreds anything inside!",
onPlace: function(pixel) {
if (window.msmWormholeTurn === "A" || !window.msmWormholeA || isEmpty(window.msmWormholeA.x, window.msmWormholeA.y)) {
window.msmWormholeA = pixel;
pixel.side = "A";
window.msmWormholeTurn = "B";
} else {
window.msmWormholeB = pixel;
pixel.side = "B";
window.msmWormholeTurn = "A";
}
},
tick: function(pixel) {
const A = window.msmWormholeA;
const B = window.msmWormholeB;
if (!A || !B || isEmpty(A.x, A.y) || isEmpty(B.x, B.y)) return;
const isOverlapping = Math.hypot(A.x - B.x, A.y - B.y) <= 3;
const list = msmNeighbors(pixel.x, pixel.y);
for (let n of list) {
if (n.element === "Wormhole") continue;
if (isOverlapping) {
n.singularityStress = (n.singularityStress || 0) + 1;
const jx = pixel.x + (Math.floor(Math.random() * 5) - 2);
const jy = pixel.y + (Math.floor(Math.random() * 5) - 2);
tryMove(n, jx, jy);
if (n.singularityStress > 55) {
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
// ============================================================================
// 7. TIME MACHINE (Vanishes Into Light, Reappears Later)
// ============================================================================
elements.TimeMachine = {
color: ["#00ffff", "#008080", "#e0ffff", "#1abc9c"],
behavior: behaviors.WALL,
category: "MySuperMod",
state: "solid",
density: 9000,
desc: "Absorbs anything touching it in a flash of light and brings it back out after a long time delay.",
tick: function(pixel) {
if (!pixel.storedQueue) pixel.storedQueue = new Array();
const list = msmNeighbors(pixel.x, pixel.y);
for (let n of list) {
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
if (pixelMap[pixel.x][outY]) pixelMap[pixel.x][outY].color = item.color;
if (isEmpty(pixel.x - 1, outY)) createPixel("flash", pixel.x - 1, outY);
if (isEmpty(pixel.x + 1, outY)) createPixel("flash", pixel.x + 1, outY);
pixel.storedQueue.splice(i, 1);
}
}
}
}
};
// ============================================================================
// 8. LIQUID-POWERED VOLCANO (Absorbs, Multiplies & Erupts Any Liquid)
// ============================================================================
elements.LiquidVolcano = {
color: ["#4a2c2a", "#6e2c00", "#3e2723", "#7e5109"],
behavior: behaviors.WALL,
category: "MySuperMod",
state: "solid",
density: 5000,
desc: "Pour any liquid into this volcano—it absorbs, multiplies, and erupts massive fountains of that exact liquid!",
tick: function(pixel) {
if (!pixel.storedLiquid) pixel.storedLiquid = null;
if (!pixel.charge) pixel.charge = 0;
const list = msmNeighbors(pixel.x, pixel.y);
for (let n of list) {
if (elements[n.element] && elements[n.element].state === "liquid") {
pixel.storedLiquid = n.element;
pixel.charge += 7;
deletePixel(n.x, n.y);
}
}
if (pixel.storedLiquid && pixel.charge > 0 && Math.random() < 0.28) {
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
// ============================================================================
// 9. ARROW-KEY CAR (Moves Left/Right & Flips Direction on Arrow Press)
// ============================================================================
elements.Car = {
color: ["#e74c3c", "#c0392b", "#f1c40f"],
behavior: behaviors.POWDER,
category: "MySuperMod",
state: "solid",
density: 3500,
desc: "Press Left Arrow or Right Arrow to drive the Car left and right and flip its direction.",
tick: function(pixel) {
pixel.idleTicks = (pixel.idleTicks || 0) + 1;
const dir = window.msmCarDir || 1;
pixel.color = dir === 1 ? "#e74c3c" : "#ff7675";
if (Math.random() < 0.38) {
if (tryMove(pixel, pixel.x + dir, pixel.y) || tryMove(pixel, pixel.x + dir, pixel.y - 1)) {
pixel.idleTicks = 0;
}
}
if (pixel.idleTicks > 900) changePixel(pixel, "RustyMech");
}
};
// ============================================================================
// 10. RUST, DUST & PLANT OVERGROWTH FOR UNTOUCHED OBJECTS
// ============================================================================
elements.RustyMech = {
color: ["#a04000", "#784212", "#2e7d32", "#5d4037"],
behavior: behaviors.POWDER,
category: "MySuperMod",
state: "solid",
density: 4500,
desc: "Rusted metal and debris overgrown with plants after being left untouched.",
tick: function(pixel) {
if (Math.random() < 0.012 && isEmpty(pixel.x, pixel.y - 1)) {
createPixel("plant", pixel.x, pixel.y - 1);
}
}
};
const msmDecayItems = ["iron", "steel", "copper", "metal_scrap", "meat", "rotten_meat", "bone"];
for (let i = 0; i < msmDecayItems.length; i++) {
const elName = msmDecayItems[i];
if (elements[elName]) {
const oldTick = elements[elName].tick;
elements[elName].tick = function(pixel) {
if (oldTick) oldTick(pixel);
pixel.idleTicks = (pixel.idleTicks || 0) + 1;
if (pixel.idleTicks > 1200 && Math.random() < 0.006) {
const isOrganic = (elName === "meat" || elName === "rotten_meat" || elName === "bone");
changePixel(pixel, isOrganic ? "dirt" : "rust");
if (isEmpty(pixel.x, pixel.y - 1)) createPixel("grass", pixel.x, pixel.y - 1);
}
};
}
}
// ============================================================================
// 11. CRACKING RAY (Spawns Creatures OR Blows Up Cloner/Void in White Light!)
// ============================================================================
elements.CrackingRay = {
color: ["#ff9900", "#ffcc00", "#ffffff", "#f39c12"],
behavior: behaviors.ENERGY,
category: "MySuperMod",
state: "gas",
density: 0.1,
desc: "Cracks objects open to release creatures. If shined on Cloner or Void, explodes in white light, evaporates all water, and sets everything else on fire!",
tick: function(pixel) {
const creatures = ["ant", "worm", "spider", "bee", "rat", "frog"];
const list = msmNeighbors(pixel.x, pixel.y);
for (let n of list) {
if (n.element === "CrackingRay") continue;
if (n.element === "cloner" || n.element === "void" || n.element === "ecloner") {
n.crackLevel = (n.crackLevel || 0) + 1;
n.color = "#ffffff";
if (n.crackLevel >= 5) {
msmWhiteLightApocalypse(n.x, n.y);
deletePixel(pixel.x, pixel.y);
return;
}
} else if (elements[n.element] && elements[n.element].state === "solid") {
if (Math.random() < 0.08) {
const critter = creatures[Math.floor(Math.random() * creatures.length)];
if (elements[critter]) changePixel(n, critter);
}
}
}
if (Math.random() < 0.3) deletePixel(pixel.x, pixel.y);
}
};
// ============================================================================
// 12. GODRAY + TORNADO & HYPER-HURRICANE SUPERCHARGE
// ============================================================================
const msmGodKeys = ["GodRay", "god_ray"];
for (let i = 0; i < msmGodKeys.length; i++) {
const key = msmGodKeys[i];
if (elements[key]) {
const oldGodTick = elements[key].tick;
elements[key].tick = function(pixel) {
if (oldGodTick) oldGodTick(pixel);
const list = msmNeighbors(pixel.x, pixel.y);
for (let n of list) {
if (n.element === "tornado" || n.element === "HyperHurricane") {
n.color = "#fff799";
n.supercharged = true;
n.life = (n.life || 200) + 350;
if (isEmpty(n.x + 1, n.y) && Math.random() < 0.25) {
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
}
// ============================================================================
// 13. GIFT ELEMENT: HYPER-HURRICANE (Massive Supercell Weather System)
// ============================================================================
elements.HyperHurricane = {
color: ["#5dade2", "#85c1e9", "#d6eaf8", "#2e4053"],
behavior: behaviors.GAS,
category: "MySuperMod",
state: "gas",
density: 0.45,
desc: "A colossal supercell hurricane with swirling wind walls, torrential rain, lightning strikes, and debris vortex lift!",
tick: function(pixel) {
pixel.life = (pixel.life || 750) - 1;
if (pixel.life <= 0) {
deletePixel(pixel.x, pixel.y);
return;
}
const drift = Math.sin(pixelTicks * 0.05) > 0 ? 1 : -1;
if (Math.random() < 0.28) {
tryMove(pixel, pixel.x + drift, pixel.y);
}
if (Math.random() < 0.1 && isEmpty(pixel.x, pixel.y + 2)) {
createPixel(pixel.goldenStorm ? "GoldenCosmicVirus" : "rain", pixel.x, pixel.y + 2);
}
if (Math.random() < 0.025 && isEmpty(pixel.x, pixel.y + 3)) {
createPixel("lightning", pixel.x, pixel.y + 3);
}
const radius = pixel.supercharged ? 9 : 6;
const nearby = msmRadiusPixels(pixel.x, pixel.y, radius);
for (let target of nearby) {
if (target.element === "GoldenCosmicVirus") {
pixel.goldenStorm = true;
pixel.color = "#ffd700";
}
if (Math.random() < 0.15 && elements[target.element] && (elements[target.element].state === "liquid" || elements[target.element].behavior === behaviors.POWDER)) {
tryMove(target, target.x - drift, target.y - 2);
}
}
}
};
