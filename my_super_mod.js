window.msmCarDir = 1;
window.msmWormholeA = null;
window.msmWormholeB = null;
window.msmWormholeTurn = "A";

document.addEventListener("keydown", function(e) {
    if (e.key === "ArrowLeft") window.msmCarDir = -1;
    if (e.key === "ArrowRight") window.msmCarDir = 1;
});

function msmNeighbors(x, y) {
    const out = new Array();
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

function msmWhiteLightApocalypse(cx, cy) {
    for (let dx = -14; dx <= 14; dx++) {
        for (let dy = -14; dy <= 14; dy++) {
            const nx = cx + dx;
            const ny = cy + dy;
            if (nx >= 1 && nx < width - 1 && ny >= 1 && ny < height - 1) {
                if (isEmpty(nx, ny)) createPixel("flash", nx, ny);
                else if (pixelMap[nx][ny]) pixelMap[nx][ny].color = "#ffffff";
            }
        }
    }
    const waterSet = new Set(["water", "salt_water", "dirty_water", "sugar_water"]);
    for (let x = 1; x < width - 1; x++) {
        for (let y = 1; y < height - 1; y++) {
            if (!isEmpty(x, y) && pixelMap[x][y]) {
                const p = pixelMap[x][y];
                if (waterSet.has(p.element)) {
                    changePixel(p, "steam");
                } else if (elements[p.element] && (elements[p.element].burn || elements[p.element].category === "life" || p.element === "wood" || p.element === "plant" || p.element === "grass" || p.element === "HeadMushroom" || p.element === "MushroomSpore")) {
                    p.burning = true;
                    p.burnStart = pixelTicks;
                }
            }
        }
    }
}

const msmContagions = new Set(["virus", "plague", "infection", "MushroomSpore", "HeadMushroom", "MagicfiedVirus", "MushroomPod", "spore_cloud"]);

elements.HealingSerum = {
    color: ["#4dffb8", "#00e68a", "#80ffd4"],
    behavior: behaviors.LIQUID,
    category: "liquids",
    state: "liquid",
    density: 1020,
    tick: function(pixel) {
        let used = false;
        for (let n of msmNeighbors(pixel.x, pixel.y)) {
            if (n.infected || n.mushroomHost || n.element === "HeadMushroom") {
                n.infected = false;
                n.mushroomHost = false;
                if (n.element === "HeadMushroom") deletePixel(n.x, n.y);
                else if (n.element === "head") n.color = pixelColorPick(n, "#f5cba7");
                else if (n.element === "body") n.color = pixelColorPick(n, "#3498db");
                used = true;
            }
            if (n.burning) { n.burning = false; used = true; }
            if (n.element === "body" || n.element === "head" || (elements[n.element] && elements[n.element].category === "life")) {
                if (n.temp > 40) n.temp = 37;
                if (n.hp !== undefined && n.hp < 100) { n.hp = 100; used = true; }
            }
            if (msmContagions.has(n.element)) { deletePixel(n.x, n.y); used = true; }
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
    tick: function(pixel) {
        let used = false;
        for (let n of msmNeighbors(pixel.x, pixel.y)) {
            if (msmContagions.has(n.element)) { changePixel(n, "steam"); used = true; }
            else if (n.infected || n.mushroomHost) {
                n.infected = false;
                n.mushroomHost = false;
                if (n.element === "head") n.color = pixelColorPick(n, "#f5cba7");
                if (n.element === "body") n.color = pixelColorPick(n, "#2ecc71");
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
    tick: function(pixel) {
        let used = false;
        for (let n of msmNeighbors(pixel.x, pixel.y)) {
            if (n.element === "body" || n.element === "head" || (elements[n.element] && elements[n.element].category === "life")) {
                if (!n.immune) {
                    n.immune = true;
                    n.infected = false;
                    n.mushroomHost = false;
                    n.color = pixelColorPick(n, n.element === "head" ? "#fae5d3" : "#5dade2");
                    used = true;
                }
            } else if (msmContagions.has(n.element)) { changePixel(n, "ash"); used = true; }
        }
        if (used) deletePixel(pixel.x, pixel.y);
    }
};

elements.MushroomPod = {
    color: ["#7d3c98", "#5b2c6f", "#a569bd"],
    behavior: behaviors.STURDY,
    category: "life",
    state: "solid",
    density: 1400,
    burn: 40,
    tick: function(pixel) {
        if (Math.random() < 0.09) {
            const dx = Math.floor(Math.random() * 3) - 1;
            const dy = Math.floor(Math.random() * 3) - 1;
            if (isEmpty(pixel.x + dx, pixel.y + dy)) createPixel("MushroomSpore", pixel.x + dx, pixel.y + dy);
        }
    }
};

elements.MushroomSpore = {
    color: ["#bb8fce", "#d2b4de", "#8e44ad"],
    behavior: behaviors.GAS,
    category: "life",
    state: "gas",
    density: 0.7,
    burn: 60,
    tick: function(pixel) {
        for (let n of msmNeighbors(pixel.x, pixel.y)) {
            if (n.immune) { changePixel(pixel, "ash"); return; }
            if ((n.element === "head" || n.element === "body" || (elements[n.element] && elements[n.element].category === "life" && !msmContagions.has(n.element))) && n.element !== "CosmicHuman") {
                n.infected = true;
                n.mushroomHost = true;
                n.color = "#8e7cc3";
                if (n.element === "head" && isEmpty(n.x, n.y - 1)) createPixel("HeadMushroom", n.x, n.y - 1);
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
    color: ["#9b59b6", "#e056fd", "#6c3483"],
    behavior: behaviors.WALL,
    category: "life",
    state: "solid",
    density: 1100,
    burn: 50,
    tick: function(pixel) {
        if (isEmpty(pixel.x, pixel.y + 1)) {
            if (!tryMove(pixel, pixel.x, pixel.y + 1)) { deletePixel(pixel.x, pixel.y); return; }
        }
        const host = pixelMap[pixel.x] && pixelMap[pixel.x][pixel.y + 1];
        if (!host) { deletePixel(pixel.x, pixel.y); return; }
        if (host.immune) { changePixel(pixel, "ash"); return; }
        if (Math.random() < 0.15) {
            const dir = Math.random() < 0.5 ? -1 : 1;
            if (tryMove(host, host.x + dir, host.y)) tryMove(pixel, host.x, host.y - 1);
        }
        if (Math.random() < 0.035 && isEmpty(pixel.x, pixel.y - 1)) createPixel("MushroomSpore", pixel.x, pixel.y - 1);
    }
};

elements.MechShell = {
    color: ["#566573", "#808b96", "#2c3e50"],
    behavior: behaviors.POWDER,
    category: "machines",
    state: "solid",
    density: 7800,
    conduct: 1,
    tick: function(pixel) {
        pixel.idleTicks = (pixel.idleTicks || 0) + 1;
        for (let n of msmNeighbors(pixel.x, pixel.y)) {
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
    color: ["#2980b9", "#3498db", "#1f618d"],
    behavior: behaviors.POWDER,
    category: "machines",
    state: "solid",
    density: 8000,
    tick: function(pixel) {
        const dir = Math.random() < 0.5 ? -1 : 1;
        if (Math.random() < 0.22) tryMove(pixel, pixel.x + dir, pixel.y);
        if (Math.random() < 0.06 && isEmpty(pixel.x + dir, pixel.y - 1)) createPixel("fire", pixel.x + dir, pixel.y - 1);
    }
};

elements.FungalMech = {
    color: ["#6c3483", "#8e44ad", "#4a235a"],
    behavior: behaviors.POWDER,
    category: "machines",
    state: "solid",
    density: 7900,
    tick: function(pixel) {
        const dir = Math.random() < 0.5 ? -1 : 1;
        if (Math.random() < 0.25) tryMove(pixel, pixel.x + dir, pixel.y);
        if (Math.random() < 0.07 && isEmpty(pixel.x, pixel.y - 1)) createPixel("MushroomSpore", pixel.x, pixel.y - 1);
    }
};

elements.MagicMech = {
    color: ["#f1c40f", "#9b59b6", "#e8daef"],
    behavior: behaviors.POWDER,
    category: "machines",
    state: "solid",
    density: 8200,
    tick: function(pixel) {
        const dir = Math.random() < 0.5 ? -1 : 1;
        if (Math.random() < 0.3) tryMove(pixel, pixel.x + dir, pixel.y);
        if (Math.random() < 0.09 && isEmpty(pixel.x + dir, pixel.y - 1)) createPixel("lightning", pixel.x + dir, pixel.y - 1);
    }
};

elements.MagicUpgrade = {
    color: ["#ff00ff", "#cc33ff", "#ffff66"],
    behavior: behaviors.ENERGY,
    category: "energy",
    state: "gas",
    density: 0.1,
    tick: function(pixel) {
        for (let n of msmNeighbors(pixel.x, pixel.y)) {
            if (n.element === "MechShell" || n.element === "PilotedMech") changePixel(n, "MagicMech");
            else if (n.element === "virus") changePixel(n, "MagicfiedVirus");
            else if (n.element === "HeadMushroom") {
                n.color = "#ff00ff";
Usa el código con precaución.
if (isEmpty(n.x, n.y - 1)) createPixel("MushroomSpore", n.x, n.y - 1);
}
}
if (Math.random() < 0.25) deletePixel(pixel.x, pixel.y);
}
};
elements.CosmicRay = {
color: ["#1a0033", "#6600cc", "#ff66ff", "#ffffff"],
behavior: behaviors.ENERGY,
category: "energy",
state: "gas",
density: 0.1,
tick: function(pixel) {
for (let n of msmNeighbors(pixel.x, pixel.y)) {
if (n.element === "CosmicRay" || n.element === "GoldenCosmicVirus" || n.element === "GoldenGas") continue;
if (n.element === "head" || n.element === "body") changePixel(n, "CosmicHuman");
else if (!n.cosmicCharged && n.element !== "CosmicHuman") {
n.cosmicCharged = true;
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
tick: function(pixel) {
const palette = ["#0d001a", "#240046", "#e0aaff", "#ffffff"];
pixel.color = palette[Math.floor(Math.random() * palette.length)];
pixel.burning = false;
pixel.infected = false;
if (Math.random() < 0.45) {
tryMove(pixel, pixel.x + (Math.floor(Math.random() * 3) - 1), pixel.y + (Math.floor(Math.random() * 3) - 1));
}
if (Math.random() < 0.14) {
const powers = ["fire", "lightning", "water", "earth", "ice", "plasma", "laser"];
const chosen = powers[Math.floor(Math.random() * powers.length)];
const dx = Math.floor(Math.random() * 3) - 1;
const dy = Math.floor(Math.random() * 3) - 1;
if (elements[chosen] && isEmpty(pixel.x + dx, pixel.y + dy)) createPixel(chosen, pixel.x + dx, pixel.y + dy);
}
}
};
elements.MidasTouch = {
color: ["#ffd700", "#ffea00", "#daa520"],
behavior: behaviors.ENERGY,
category: "energy",
state: "gas",
density: 0.1,
tick: function(pixel) {
for (let n of msmNeighbors(pixel.x, pixel.y)) {
if (n.element === "MagicfiedVirus") {
changePixel(n, "GoldenCosmicVirus");
deletePixel(pixel.x, pixel.y);
return;
} else if (!["MidasTouch", "GoldenCosmicVirus", "CosmicHuman", "gold"].includes(n.element)) {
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
tick: function(pixel) {
for (let n of msmNeighbors(pixel.x, pixel.y)) {
if (n.immune) { changePixel(pixel, "ash"); return; }
if (n.element === "MidasTouch") { changePixel(pixel, "GoldenCosmicVirus"); return; }
if (n.element === "virus" && Math.random() < 0.12) changePixel(n, "MagicfiedVirus");
}
}
};
elements.GoldenCosmicVirus = {
color: ["#ffd700", "#fff066", "#d4af37", "#ffaa00"],
behavior: behaviors.LIQUID,
category: "special",
state: "liquid",
density: 1150,
tick: function(pixel) {
for (let n of msmNeighbors(pixel.x, pixel.y)) {
if (n.element === "GoldenCosmicVirus" || n.element === "GoldenGas") continue;
n.dissolveProgress = (n.dissolveProgress || 0) + 1;
n.color = "#ffd700";
const limit = (n.element === "CosmicHuman") ? 220 : 50;
if (n.dissolveProgress >= limit) changePixel(n, "GoldenGas");
}
}
};
elements.GoldenGas = {
color: ["#ffe066", "#fff5cc", "#ffd700"],
behavior: behaviors.GAS,
category: "gases",
state: "gas",
density: 0.35,
tick: function(pixel) {
if (Math.random() < 0.02) deletePixel(pixel.x, pixel.y);
}
};
elements.Wormhole = {
color: ["#6a0dad", "#9b30ff", "#3b0066"],
behavior: behaviors.WALL,
category: "special",
state: "solid",
density: 9999,
onPlace: function(pixel) {
if (window.msmWormholeTurn === "A" || !window.msmWormholeA || isEmpty(window.msmWormholeA.x, window.msmWormholeA.y)) {
window.msmWormholeA = pixel;
window.msmWormholeTurn = "B";
} else {
window.msmWormholeB = pixel;
window.msmWormholeTurn = "A";
}
},
tick: function(pixel) {
const A = window.msmWormholeA;
const B = window.msmWormholeB;
if (!A || !B || isEmpty(A.x, A.y) || isEmpty(B.x, B.y)) return;
const isOverlapping = Math.hypot(A.x - B.x, A.y - B.y) <= 3;
for (let n of msmNeighbors(pixel.x, pixel.y)) {
if (n.element === "Wormhole") continue;
if (isOverlapping) {
n.singularityStress = (n.singularityStress || 0) + 1;
tryMove(n, pixel.x + (Math.floor(Math.random() * 5) - 2), pixel.y + (Math.floor(Math.random() * 5) - 2));
if (n.singularityStress > 55) changePixel(n, Math.random() < 0.5 ? "dust" : "explosion");
} else {
if (n.tpCooldown && pixelTicks - n.tpCooldown < 15) continue;
const target = (pixel === A) ? B : A;
const exitX = target.x + (Math.floor(Math.random() * 3) - 1);
const exitY = target.y + 1;
if (isEmpty(exitX, exitY)) { movePixel(n, exitX, exitY); n.tpCooldown = pixelTicks; }
}
}
}
};
elements.TimeMachine = {
color: ["#00ffff", "#008080", "#e0ffff"],
behavior: behaviors.WALL,
category: "machines",
state: "solid",
density: 9000,
tick: function(pixel) {
if (!pixel.storedQueue) pixel.storedQueue = new Array();
for (let n of msmNeighbors(pixel.x, pixel.y)) {
if (n.element === "TimeMachine" || n.element === "flash") continue;
pixel.storedQueue.push({ element: n.element, color: n.color, returnTick: pixelTicks + 1800 });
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
elements.LiquidVolcano = {
color: ["#4a2c2a", "#6e2c00", "#3e2723"],
behavior: behaviors.WALL,
category: "land",
state: "solid",
density: 5000,
tick: function(pixel) {
if (!pixel.storedLiquid) pixel.storedLiquid = null;
if (!pixel.charge) pixel.charge = 0;
for (let n of msmNeighbors(pixel.x, pixel.y)) {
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
elements.Car = {
color: ["#e74c3c", "#c0392b", "#f1c40f"],
behavior: behaviors.POWDER,
category: "machines",
state: "solid",
density: 3500,
tick: function(pixel) {
pixel.idleTicks = (pixel.idleTicks || 0) + 1;
const dir = window.msmCarDir || 1;
pixel.color = dir === 1 ? "#e74c3c" : "#ff7675";
if (Math.random() < 0.38) {
if (tryMove(pixel, pixel.x + dir, pixel.y) || tryMove(pixel, pixel.x + dir, pixel.y - 1)) pixel.idleTicks = 0;
}
if (pixel.idleTicks > 900) changePixel(pixel, "RustyMech");
}
};
elements.RustyMech = {
color: ["#a04000", "#784212", "#2e7d32"],
behavior: behaviors.POWDER,
category: "land",
state: "solid",
density: 4500,
tick: function(pixel) {
if (Math.random() < 0.012 && isEmpty(pixel.x, pixel.y - 1)) createPixel("plant", pixel.x, pixel.y - 1);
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
elements.CrackingRay = {
color: ["#ff9900", "#ffcc00", "#ffffff"],
behavior: behaviors.ENERGY,
category: "energy",
state: "gas",
density: 0.1,
tick: function(pixel) {
const creatures = ["ant", "worm", "spider", "bee", "rat", "frog"];
for (let n of msmNeighbors(pixel.x, pixel.y)) {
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
const msmGodKeys = ["GodRay", "god_ray"];
for (let i = 0; i < msmGodKeys.length; i++) {
const key = msmGodKeys[i];
if (elements[key]) {
const oldGodTick = elements[key].tick;
elements[key].tick = function(pixel) {
if (oldGodTick) oldGodTick(pixel);
for (let n of msmNeighbors(pixel.x, pixel.y)) {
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
elements.HyperHurricane = {
color: ["#5dade2", "#85c1e9", "#d6eaf8", "#2e4053"],
behavior: behaviors.GAS,
category: "special",
state: "gas",
density: 0.45,
tick: function(pixel) {
pixel.life = (pixel.life || 750) - 1;
if (pixel.life <= 0) { deletePixel(pixel.x, pixel.y); return; }
const drift = Math.sin(pixelTicks * 0.05) > 0 ? 1 : -1;
if (Math.random() < 0.28) tryMove(pixel, pixel.x + drift, pixel.y);
if (Math.random() < 0.1 && isEmpty(pixel.x, pixel.y + 2)) createPixel(pixel.goldenStorm ? "GoldenCosmicVirus" : "rain", pixel.x, pixel.y + 2);
if (Math.random() < 0.025 && isEmpty(pixel.x, pixel.y + 3)) createPixel("lightning", pixel.x, pixel.y + 3);
const radius = pixel.supercharged ? 9 : 6;
const rx = pixel.x + (Math.floor(Math.random() * (radius * 2 + 1)) - radius);
const ry = pixel.y + (Math.floor(Math.random() * (radius * 2 + 1)) - radius);
if (!isEmpty(rx, ry, true) && pixelMap[rx] && pixelMap[rx][ry]) {
const target = pixelMap[rx][ry];
if (target.element === "GoldenCosmicVirus") { pixel.goldenStorm = true; pixel.color = "#ffd700"; }
if (Math.random() < 0.15 && elements[target.element] && (elements[target.element].state === "liquid" || elements[target.element].behavior === behaviors.POWDER)) {
tryMove(target, target.x - drift, target.y - 2);
}
}
}
};
