const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d', { willReadFrequently: true });
const textCanvas = document.getElementById('textCanvas');
const textCtx = textCanvas.getContext('2d', { willReadFrequently: true });

let particlesArray = [];
let animationFrame;
let width, height;

// Mouse Interaction
let mouse = {
  x: null,
  y: null,
  radius: 80
};

window.addEventListener('mousemove', (event) => {
  mouse.x = event.x;
  mouse.y = event.y;
});
window.addEventListener('mouseout', () => {
  mouse.x = null;
  mouse.y = null;
});

// UI Controls
const textInput = document.getElementById('textInput');
const fontFamilyCtrl = document.getElementById('fontFamily');
const resolutionCtrl = document.getElementById('resolution');
const resolutionVal = document.getElementById('resolutionVal');
const frictionCtrl = document.getElementById('friction');
const frictionVal = document.getElementById('frictionVal');
const returnSpeedCtrl = document.getElementById('returnSpeed');
const returnSpeedVal = document.getElementById('returnSpeedVal');
const mouseRadiusCtrl = document.getElementById('mouseRadius');
const mouseRadiusVal = document.getElementById('mouseRadiusVal');
const paletteCtrl = document.getElementById('palette');
const btnExplode = document.getElementById('btn-explode');
const btnExport = document.getElementById('btn-export');

let config = {
  text: textInput.value,
  fontFamily: fontFamilyCtrl.value,
  resolution: parseInt(resolutionCtrl.value),
  friction: parseFloat(frictionCtrl.value),
  returnSpeed: parseFloat(returnSpeedCtrl.value),
  mouseRadius: parseInt(mouseRadiusCtrl.value),
  palette: paletteCtrl.value,
};

// Curated Color Palettes (Highly Harmonious)
const palettes = {
  monochrome: ['#FFFFFF', '#E2E8F0', '#94A3B8'],
  synthwave: ['#F72585', '#7209B7', '#3A0CA3', '#4361EE', '#4CC9F0'],
  ocean: ['#03045E', '#0077B6', '#00B4D8', '#90E0EF', '#CAF0F8'],
  aurora: ['#06D6A0', '#1B9AAA', '#EF476F', '#FFC436'],
  fire: ['#370617', '#6A040F', '#9D0208', '#D00000', '#DC2F02', '#E85D04', '#F48C06'],
  velvet: ['#1A1016', '#4A0E4E', '#8B2635', '#D2601A', '#E4C396'], // Blackish, Purple, Maroon, Orange, Beige
  pastel: ['#FFCDB2', '#FFB4A2', '#E5989B', '#B5838D', '#6D6875']
};

/**
 * Handle high-DPI (Retina) displays safely 
 */
function resize() {
  width = window.innerWidth;
  height = window.innerHeight;
  const dpr = window.devicePixelRatio || 1;
  
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  ctx.scale(dpr, dpr);
  
  textCanvas.width = width;
  textCanvas.height = height;
  // Intentionally not scaling textCtx by dpr to map 1:1 with CSS pixel space
}

/**
 * Scan text to generate particle origins
 */
function generateTextParticles() {
  particlesArray = [];
  
  // Clear text canvas
  textCtx.clearRect(0, 0, width, height);
  
  // Configure typography
  let fontSize = Math.min(width / (config.text.length * 0.6), 300); 
  textCtx.font = `900 ${fontSize}px ${config.fontFamily}`;
  textCtx.fillStyle = 'white';
  textCtx.textAlign = 'center';
  textCtx.textBaseline = 'middle';
  
  // Draw text in center
  textCtx.fillText(config.text, width / 2, height / 2);
  
  // Scan pixels
  const textData = textCtx.getImageData(0, 0, width, height);
  
  // Update UI root variables depending on palette
  const colors = palettes[config.palette];
  const accentColor = colors.length > 1 ? colors[1] : colors[0];
  document.documentElement.style.setProperty('--accent', accentColor);
  document.documentElement.style.setProperty('--accent-glow', `${accentColor}80`);

  // Loop through pixel data based on resolution
  for (let y = 0; y < height; y += config.resolution) {
    for (let x = 0; x < width; x += config.resolution) {
      const index = (y * width + x) * 4;
      const alpha = textData.data[index + 3];
      
      // If pixel is opaque enough, spawn a particle
      if (alpha > 128) {
        let pColor = colors[Math.floor(Math.random() * colors.length)];
        particlesArray.push(new Particle(x, y, pColor));
      }
    }
  }
}

/**
 * Particle Class defining interactive elements
 */
class Particle {
  constructor(x, y, color) {
    this.originX = x;
    this.originY = y;
    // Initial spawn state: randomized to fall into place
    this.x = Math.random() * width;
    this.y = Math.random() * height;
    
    this.vx = (Math.random() - 0.5) * 10;
    this.vy = (Math.random() - 0.5) * 10;
    
    this.color = color;
    this.size = Math.max(1, config.resolution / 2);
    
    // Slight randomization for individual movement feel
    this.offset = Math.random() * 100;
  }

  update() {
    // 1. Mouse Interaction (Repulsion)
    if (mouse.x != null && mouse.y != null) {
      let dx = mouse.x - this.x;
      let dy = mouse.y - this.y;
      let distance = Math.sqrt(dx * dx + dy * dy);
      
      if (distance < mouse.radius) {
        // Calculate force based on proximity to mouse
        const forceDirectionX = dx / distance;
        const forceDirectionY = dy / distance;
        const force = (mouse.radius - distance) / mouse.radius;
        const pushForce = force * 5; 
        
        this.vx -= forceDirectionX * pushForce;
        this.vy -= forceDirectionY * pushForce;
      }
    }
    
    // 2. Return to origin force
    let rDx = this.originX - this.x;
    let rDy = this.originY - this.y;
    
    this.vx += rDx * config.returnSpeed;
    this.vy += rDy * config.returnSpeed;
    
    // 3. Friction to settle down
    this.vx *= config.friction;
    this.vy *= config.friction;
    
    // Apply velocity
    this.x += this.vx;
    this.y += this.vy;
  }

  draw() {
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fillStyle = this.color;
    ctx.fill();
  }
}

/**
 * Main render loop
 */
function animate() {
  ctx.clearRect(0, 0, width, height);

  ctx.globalCompositeOperation = 'screen';
  particlesArray.forEach(p => {
    p.update();
    p.draw();
  });
  ctx.globalCompositeOperation = 'source-over';

  animationFrame = requestAnimationFrame(animate);
}

/**
 * Initialization
 */
function init() {
  resize();
  generateTextParticles();
}

// ---------------------------------------------------------------------------
// Event Listeners for Interactivity
// ---------------------------------------------------------------------------
window.addEventListener('resize', () => {
    cancelAnimationFrame(animationFrame);
    init();
    animate();
});

function updateParams() {
   config.text = textInput.value || "DESIGN";
   config.fontFamily = fontFamilyCtrl.value;
   config.resolution = parseInt(resolutionCtrl.value);
   config.friction = parseFloat(frictionCtrl.value);
   config.returnSpeed = parseFloat(returnSpeedCtrl.value);
   
   mouse.radius = parseInt(mouseRadiusCtrl.value);
   
   config.palette = paletteCtrl.value;

   resolutionVal.innerText = config.resolution;
   frictionVal.innerText = config.friction.toFixed(2);
   returnSpeedVal.innerText = config.returnSpeed.toFixed(2);
   mouseRadiusVal.innerText = mouse.radius;
}

// Full re-init for typography/layout changes
textInput.addEventListener('input', () => {
  updateParams();
  generateTextParticles();
});

fontFamilyCtrl.addEventListener('change', () => {
  updateParams();
  // Brief delay to ensure font loads
  setTimeout(generateTextParticles, 100);
});

resolutionCtrl.addEventListener('input', () => {
  updateParams();
  generateTextParticles();
});

paletteCtrl.addEventListener('change', () => {
  updateParams();
  // Assign new colors to existing particles instead of full recreation
  const colors = palettes[config.palette];
  particlesArray.forEach(p => {
    p.color = colors[Math.floor(Math.random() * colors.length)];
  });
});

// Real-time params
frictionCtrl.addEventListener('input', updateParams);
returnSpeedCtrl.addEventListener('input', updateParams);
mouseRadiusCtrl.addEventListener('input', updateParams);

// Explode Interaction
btnExplode.addEventListener('click', () => {
  particlesArray.forEach(p => {
    p.vx = (Math.random() - 0.5) * 100;
    p.vy = (Math.random() - 0.5) * 100;
  });
});

// Export 
btnExport.addEventListener('click', () => {
    // Fill background so PNG isn't transparent if we want the actual look
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = width;
    exportCanvas.height = height;
    const exportCtx = exportCanvas.getContext('2d');
    
    // Draw background
    let grad = exportCtx.createRadialGradient(width/2, height/2, 0, width/2, height/2, height);
    grad.addColorStop(0, '#1e1e28');
    grad.addColorStop(0.8, '#030305');
    exportCtx.fillStyle = grad;
    exportCtx.fillRect(0, 0, width, height);
    
    // Draw particles
    exportCtx.drawImage(canvas, 0, 0);

    const link = document.createElement('a');
    link.download = `kinetic-type-${config.text.toLowerCase()}.png`;
    link.href = exportCanvas.toDataURL('image/png', 1.0);
    link.click();
});

// Bootstrap
init();
// Delay initial render slightly to ensure fonts are loaded
document.fonts.ready.then(() => {
    generateTextParticles();
    animate();
});
