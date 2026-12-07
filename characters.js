/* ==========================================================================
   SANTA'S TOY FACTORY — Articulated 3D-Cartoon SVG Characters (characters.js)
   Used exclusively in Action Song ("Move with Santa.mp3")
   Shared anatomical rig on viewBox="0 0 260 320" so every limb pivots cleanly
   at its exact shoulder, elbow, neck, and hip coordinates!
   ========================================================================== */

(() => {
  'use strict';

  /* Shared Rig Coordinate Reference (viewBox 0 0 260 320):
     - Neck / Head pivot:        (130, 128)
     - Left Shoulder pivot:      (86, 152)   Left Elbow:  (60, 184)
     - Right Shoulder pivot:     (174, 152)  Right Elbow: (200, 184)
     - Left Hip pivot:           (108, 232)
     - Right Hip pivot:          (152, 232)
     - Clap Impact center:       (130, 174)
  */

  function createClapImpactMarkup() {
    return `
      <g class="clap-impact" aria-hidden="true">
        <circle cx="130" cy="186" r="28" fill="url(#fx-clap-glow)" opacity="0.95"/>
        <polygon points="130,152 137,174 160,170 143,186 160,202 137,198 130,220 123,198 100,202 117,186 100,170 123,174"
                 fill="#fff8b0" stroke="#ffb300" stroke-width="2.5" stroke-linejoin="round"/>
        <circle cx="98" cy="162" r="5" fill="#fff59d"/>
        <circle cx="162" cy="162" r="5" fill="#fff59d"/>
        <circle cx="130" cy="146" r="5.5" fill="#ffffff"/>
      </g>
    `;
  }

  /* ------------------------------------------------------------------------
     1. ARTICULATED SANTA CLAUS (3D Cartoon Style)
     ------------------------------------------------------------------------ */
  function createSantaSVG() {
    return `
      <svg class="char-rig rig-santa" viewBox="0 0 260 320" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Santa Claus dancing">
        <defs>
          <radialGradient id="s-red" cx="35%" cy="28%" r="72%">
            <stop offset="0%" stop-color="#ff5252"/>
            <stop offset="55%" stop-color="#d31d1d"/>
            <stop offset="100%" stop-color="#870d0d"/>
          </radialGradient>
          <radialGradient id="s-skin" cx="40%" cy="32%" r="68%">
            <stop offset="0%" stop-color="#ffe0c8"/>
            <stop offset="65%" stop-color="#f7b794"/>
            <stop offset="100%" stop-color="#dc8e68"/>
          </radialGradient>
          <radialGradient id="s-fur" cx="40%" cy="30%" r="72%">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="70%" stop-color="#f3f4f8"/>
            <stop offset="100%" stop-color="#cbd5e1"/>
          </radialGradient>
          <linearGradient id="s-gold" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#fff59d"/>
            <stop offset="50%" stop-color="#fbc02d"/>
            <stop offset="100%" stop-color="#b4690e"/>
          </linearGradient>
          <radialGradient id="s-boot" cx="35%" cy="25%" r="72%">
            <stop offset="0%" stop-color="#6b4226"/>
            <stop offset="65%" stop-color="#3d2211"/>
            <stop offset="100%" stop-color="#211007"/>
          </radialGradient>
          <radialGradient id="fx-clap-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="1"/>
            <stop offset="45%" stop-color="#ffe066" stop-opacity="0.85"/>
            <stop offset="100%" stop-color="#ff9800" stop-opacity="0"/>
          </radialGradient>
        </defs>

        <g class="rig-body">
          <!-- LEGS (Pivots at hips: 108,232 and 152,232) -->
          <g class="rig-legs">
            <g class="rig-leg-left">
              <rect x="92" y="226" width="32" height="52" rx="14" fill="url(#s-red)"/>
              <ellipse cx="108" cy="274" rx="20" ry="9" fill="url(#s-fur)"/>
              <path d="M88,278 Q88,302 108,302 L126,302 Q132,302 130,290 L125,274 Z" fill="url(#s-boot)"/>
              <ellipse cx="103" cy="291" rx="8" ry="3.5" fill="rgba(255,255,255,0.22)"/>
            </g>
            <g class="rig-leg-right">
              <rect x="136" y="226" width="32" height="52" rx="14" fill="url(#s-red)"/>
              <ellipse cx="152" cy="274" rx="20" ry="9" fill="url(#s-fur)"/>
              <path d="M135,274 L130,290 Q128,302 134,302 L154,302 Q174,302 172,278 Z" fill="url(#s-boot)"/>
              <ellipse cx="157" cy="291" rx="8" ry="3.5" fill="rgba(255,255,255,0.22)"/>
            </g>
          </g>

          <!-- TORSO + HEAD + ARMS (arms painted above torso so clapping hands meet visibly in front!) -->
          <g class="rig-torso">
            <!-- Jolly Round Velvet Coat -->
            <ellipse cx="130" cy="190" rx="58" ry="56" fill="url(#s-red)"/>
            <!-- Soft belly specular highlight -->
            <ellipse cx="114" cy="174" rx="22" ry="28" fill="rgba(255,255,255,0.14)"/>
            <!-- Center white fur trim -->
            <rect x="122" y="138" width="16" height="96" rx="8" fill="url(#s-fur)"/>
            <!-- Bottom fluffy coat hem -->
            <path d="M74,228 Q130,248 186,228 Q192,240 182,246 Q130,262 78,246 Q68,240 74,228 Z" fill="url(#s-fur)"/>
            <!-- Leather Belt & Golden Buckle -->
            <path d="M73,196 Q130,210 187,196 L186,214 Q130,228 74,214 Z" fill="#231612"/>
            <rect x="114" y="196" width="32" height="25" rx="6" fill="url(#s-gold)" stroke="#8c4f00" stroke-width="2"/>
            <rect x="122" y="203" width="16" height="11" rx="2.5" fill="#231612"/>

            <!-- HEAD (Pivot at neck: 130,128) -->
            <g class="rig-head">
              <!-- Ears -->
              <circle cx="88" cy="96" r="11" fill="url(#s-skin)"/>
              <circle cx="172" cy="96" r="11" fill="url(#s-skin)"/>
              <!-- Face -->
              <circle cx="130" cy="94" r="41" fill="url(#s-skin)"/>
              <!-- Rosy cheeks -->
              <ellipse cx="105" cy="102" rx="10" ry="6.5" fill="#ff7070" opacity="0.52"/>
              <ellipse cx="155" cy="102" rx="10" ry="6.5" fill="#ff7070" opacity="0.52"/>
              <!-- Glossy Eyes -->
              <ellipse cx="115" cy="87" rx="5.5" ry="6.8" fill="#1e293b"/>
              <circle cx="113.5" cy="84.5" r="2.2" fill="#ffffff"/>
              <ellipse cx="145" cy="87" rx="5.5" ry="6.8" fill="#1e293b"/>
              <circle cx="143.5" cy="84.5" r="2.2" fill="#ffffff"/>
              <!-- Fluffy White Eyebrows -->
              <path d="M104,76 Q115,70 124,75" fill="none" stroke="#ffffff" stroke-width="5.5" stroke-linecap="round"/>
              <path d="M136,75 Q145,70 156,76" fill="none" stroke="#ffffff" stroke-width="5.5" stroke-linecap="round"/>
              <!-- Full Fluffy 3D Beard -->
              <path d="M89,98 C84,126 100,156 130,158 C160,156 176,126 171,98 C164,114 150,118 130,118 C110,118 96,114 89,98 Z" fill="url(#s-fur)"/>
              <!-- Happy open smile -->
              <path d="M118,113 Q130,126 142,113 Z" fill="#8b1e24"/>
              <ellipse cx="130" cy="120" rx="6" ry="3" fill="#ff8a80"/>
              <!-- Curly Mustache -->
              <path d="M130,104 C121,98 104,102 99,112 C108,116 122,113 130,109 C138,113 152,116 161,112 C156,102 139,98 130,104 Z" fill="#ffffff" stroke="#e2e8f0" stroke-width="1"/>
              <!-- Round Button Nose -->
              <ellipse cx="130" cy="99" rx="9" ry="7.2" fill="#f08060"/>
              <ellipse cx="127" cy="96.5" rx="3" ry="2" fill="rgba(255,255,255,0.55)"/>

              <!-- Santa Hat + Bouncing Pom-Pom Tip -->
              <g class="rig-hat-tip">
                <path d="M88,68 C94,28 138,14 166,34 C178,43 186,58 188,72 C176,66 164,62 154,60 C138,54 112,58 88,68 Z" fill="url(#s-red)"/>
                <circle cx="190" cy="74" r="13" fill="url(#s-fur)"/>
              </g>
              <path d="M84,68 Q130,52 176,68 Q180,81 170,83 Q130,71 90,83 Q80,81 84,68 Z" fill="url(#s-fur)"/>
            </g>

            <!-- Left Arm (Shoulder: 86,152 -> Elbow: 60,184) -->
            <g class="rig-arm-left">
              <path d="M90,144 C72,148 58,162 56,184 C55,193 68,197 76,188 C84,178 92,166 96,158 Z" fill="url(#s-red)"/>
              <g class="rig-forearm-left">
                <path d="M56,180 C46,196 42,212 46,222 C52,230 66,227 72,214 C77,202 77,190 72,182 Z" fill="url(#s-red)"/>
                <ellipse cx="56" cy="221" rx="14" ry="8" transform="rotate(14 56 221)" fill="url(#s-fur)"/>
                <circle cx="52" cy="234" r="13.5" fill="url(#s-skin)"/>
                <circle cx="63" cy="231" r="6" fill="url(#s-skin)"/>
              </g>
            </g>

            <!-- Right Arm (Shoulder: 174,152 -> Elbow: 200,184) -->
            <g class="rig-arm-right">
              <path d="M170,144 C188,148 202,162 204,184 C205,193 192,197 184,188 C176,178 168,166 164,158 Z" fill="url(#s-red)"/>
              <g class="rig-forearm-right">
                <path d="M204,180 C214,196 218,212 214,222 C208,230 194,227 188,214 C183,202 183,190 188,182 Z" fill="url(#s-red)"/>
                <ellipse cx="204" cy="221" rx="14" ry="8" transform="rotate(-14 204 221)" fill="url(#s-fur)"/>
                <circle cx="208" cy="234" r="13.5" fill="url(#s-skin)"/>
                <circle cx="197" cy="231" r="6" fill="url(#s-skin)"/>
              </g>
            </g>

            ${createClapImpactMarkup()}
          </g>
        </g>
      </svg>
    `;
  }

  /* ------------------------------------------------------------------------
     2. ARTICULATED CHRISTMAS ELF (3D Cartoon Style)
     ------------------------------------------------------------------------ */
  function createElfSVG() {
    return `
      <svg class="char-rig rig-elf" viewBox="0 0 260 320" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Christmas Elf dancing">
        <defs>
          <radialGradient id="e-green" cx="35%" cy="28%" r="72%">
            <stop offset="0%" stop-color="#4ade80"/>
            <stop offset="55%" stop-color="#1e9e49"/>
            <stop offset="100%" stop-color="#0f5a28"/>
          </radialGradient>
          <radialGradient id="e-skin" cx="40%" cy="32%" r="68%">
            <stop offset="0%" stop-color="#ffe6d2"/>
            <stop offset="68%" stop-color="#f7be9d"/>
            <stop offset="100%" stop-color="#d8906c"/>
          </radialGradient>
          <radialGradient id="e-hair" cx="35%" cy="28%" r="72%">
            <stop offset="0%" stop-color="#f59e0b"/>
            <stop offset="55%" stop-color="#c25918"/>
            <stop offset="100%" stop-color="#7c2d12"/>
          </radialGradient>
          <pattern id="e-stripes" width="16" height="16" patternUnits="userSpaceOnUse">
            <rect width="16" height="8" fill="#ffffff"/>
            <rect y="8" width="16" height="8" fill="#dc2626"/>
          </pattern>
          <linearGradient id="e-gold" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#fff59d"/>
            <stop offset="50%" stop-color="#facc15"/>
            <stop offset="100%" stop-color="#b45309"/>
          </linearGradient>
          <radialGradient id="e-boot" cx="35%" cy="25%" r="72%">
            <stop offset="0%" stop-color="#b4692e"/>
            <stop offset="65%" stop-color="#783d14"/>
            <stop offset="100%" stop-color="#452008"/>
          </radialGradient>
        </defs>

        <g class="rig-body">
          <!-- STRIPED LEGS + CURLED ELF SHOES -->
          <g class="rig-legs">
            <g class="rig-leg-left">
              <rect x="99" y="226" width="22" height="54" rx="10" fill="url(#e-stripes)" stroke="#dc2626" stroke-width="1"/>
              <!-- Curled shoe -->
              <path d="M97,276 L122,276 L123,298 L88,299 Q77,298 78,287 Q80,280 87,285 Q92,288 97,276 Z" fill="url(#e-boot)"/>
              <circle cx="80" cy="284" r="5" fill="url(#e-gold)"/>
            </g>
            <g class="rig-leg-right">
              <rect x="139" y="226" width="22" height="54" rx="10" fill="url(#e-stripes)" stroke="#dc2626" stroke-width="1"/>
              <path d="M138,276 L163,276 Q168,288 173,285 Q180,280 182,287 Q183,298 172,299 L137,298 Z" fill="url(#e-boot)"/>
              <circle cx="180" cy="284" r="5" fill="url(#e-gold)"/>
            </g>
          </g>

          <!-- TORSO + HEAD + ARMS (arms above torso for clapping in front!) -->
          <g class="rig-torso">
            <!-- Festive Green Tunic -->
            <path d="M96,144 L164,144 L178,236 Q130,248 82,236 Z" fill="url(#e-green)"/>
            <ellipse cx="118" cy="176" rx="16" ry="26" fill="rgba(255,255,255,0.14)"/>
            <!-- Zig-zag white festive collar -->
            <polygon points="94,142 108,162 120,148 130,166 140,148 152,162 166,142" fill="#ffffff" stroke="#e2e8f0" stroke-width="1"/>
            <!-- Gold buttons -->
            <circle cx="130" cy="178" r="4.5" fill="url(#e-gold)"/>
            <circle cx="130" cy="193" r="4.5" fill="url(#e-gold)"/>
            <!-- Tunic golden hem -->
            <path d="M84,230 Q130,242 176,230" fill="none" stroke="url(#e-gold)" stroke-width="4" stroke-linecap="round"/>
            <!-- Belt + Gold Buckle -->
            <rect x="89" y="201" width="82" height="15" rx="4" fill="#5c2c16"/>
            <rect x="118" y="198" width="24" height="21" rx="4" fill="url(#e-gold)" stroke="#8c4f00" stroke-width="1.5"/>
            <rect x="124" y="204" width="12" height="9" rx="2" fill="#5c2c16"/>

            <!-- HEAD (Pivot at neck: 130,128) -->
            <g class="rig-head">
              <!-- Fluffy ginger hair curls behind head -->
              <circle cx="94" cy="108" r="18" fill="url(#e-hair)"/>
              <circle cx="166" cy="108" r="18" fill="url(#e-hair)"/>
              <!-- Pointy Elf Ears -->
              <path d="M90,94 L66,82 Q74,104 92,107 Z" fill="url(#e-skin)"/>
              <path d="M170,94 L194,82 Q186,104 168,107 Z" fill="url(#e-skin)"/>
              <!-- Face -->
              <circle cx="130" cy="96" r="39" fill="url(#e-skin)"/>
              <!-- Rosy cheeks -->
              <ellipse cx="105" cy="106" rx="9.5" ry="6" fill="#ff7a8a" opacity="0.52"/>
              <ellipse cx="155" cy="106" rx="9.5" ry="6" fill="#ff7a8a" opacity="0.52"/>
              <!-- Big Sparkly Emerald Eyes -->
              <ellipse cx="114" cy="93" rx="7" ry="8.5" fill="#0f766e"/>
              <ellipse cx="114" cy="93" rx="4.2" ry="5.5" fill="#0f172a"/>
              <circle cx="111.5" cy="89.5" r="2.6" fill="#ffffff"/>
              <circle cx="116.5" cy="96" r="1.2" fill="#ffffff"/>

              <ellipse cx="146" cy="93" rx="7" ry="8.5" fill="#0f766e"/>
              <ellipse cx="146" cy="93" rx="4.2" ry="5.5" fill="#0f172a"/>
              <circle cx="143.5" cy="89.5" r="2.6" fill="#ffffff"/>
              <circle cx="148.5" cy="96" r="1.2" fill="#ffffff"/>

              <!-- Cute Nose & Big Cheerful Smile -->
              <ellipse cx="130" cy="103" rx="5.5" ry="4" fill="#eb9b78"/>
              <path d="M115,113 Q130,127 145,113 Q130,117 115,113 Z" fill="#b91c1c"/>
              <path d="M119,114 Q130,117 141,114" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/>

              <!-- Ginger Bangs -->
              <path d="M92,84 C102,66 126,64 138,76 C148,66 164,70 169,86 C158,76 144,79 135,84 C124,74 106,75 92,84 Z" fill="url(#e-hair)"/>

              <!-- Pointy Elf Hat with Golden Jingle Bell -->
              <g class="rig-hat-tip">
                <path d="M90,70 C92,26 122,8 148,22 C164,30 170,52 172,68 Z" fill="url(#e-green)"/>
                <path d="M104,26 C86,20 74,34 70,50 C82,42 96,42 106,46 Z" fill="url(#e-green)"/>
                <circle cx="69" cy="54" r="10.5" fill="url(#e-gold)" stroke="#a16207" stroke-width="1.5"/>
                <circle cx="66" cy="51" r="3" fill="rgba(255,255,255,0.6)"/>
              </g>
              <!-- Red & White Hat Brim -->
              <path d="M86,68 Q130,52 174,68 L173,77 Q130,62 87,77 Z" fill="#ffffff"/>
              <path d="M84,74 Q130,58 176,74 Q178,83 170,84 Q130,70 90,84 Q82,83 84,74 Z" fill="#dc2626"/>
            </g>

            <!-- Left Arm (Shoulder: 86,152 -> Elbow: 60,184) -->
            <g class="rig-arm-left">
              <path d="M94,146 C76,150 61,164 58,184 C57,192 69,195 76,187 C84,177 92,166 98,158 Z" fill="url(#e-green)"/>
              <g class="rig-forearm-left">
                <path d="M58,180 C49,195 45,210 50,220 C56,227 68,223 73,211 C77,200 76,189 72,182 Z" fill="url(#e-green)"/>
                <ellipse cx="58" cy="219" rx="12" ry="6.5" transform="rotate(14 58 219)" fill="#dc2626"/>
                <circle cx="54" cy="231" r="11.5" fill="url(#e-skin)"/>
                <circle cx="64" cy="228" r="5" fill="url(#e-skin)"/>
              </g>
            </g>

            <!-- Right Arm (Shoulder: 174,152 -> Elbow: 200,184) -->
            <g class="rig-arm-right">
              <path d="M166,146 C184,150 199,164 202,184 C203,192 191,195 184,187 C176,177 168,166 162,158 Z" fill="url(#e-green)"/>
              <g class="rig-forearm-right">
                <path d="M202,180 C211,195 215,210 210,220 C204,227 192,223 187,211 C183,200 184,189 188,182 Z" fill="url(#e-green)"/>
                <ellipse cx="202" cy="219" rx="12" ry="6.5" transform="rotate(-14 202 219)" fill="#dc2626"/>
                <circle cx="206" cy="231" r="11.5" fill="url(#e-skin)"/>
                <circle cx="196" cy="228" r="5" fill="url(#e-skin)"/>
              </g>
            </g>

            ${createClapImpactMarkup()}
          </g>
        </g>
      </svg>
    `;
  }

  /* ------------------------------------------------------------------------
     3. ARTICULATED SNOWMAN (3D Cartoon Style)
     ------------------------------------------------------------------------ */
  function createSnowmanSVG() {
    return `
      <svg class="char-rig rig-snowman" viewBox="0 0 260 320" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Snowman dancing">
        <defs>
          <radialGradient id="sn-snow" cx="34%" cy="28%" r="72%">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="68%" stop-color="#eaf4ff"/>
            <stop offset="100%" stop-color="#b8d4f0"/>
          </radialGradient>
          <radialGradient id="sn-red" cx="35%" cy="28%" r="72%">
            <stop offset="0%" stop-color="#ff6b6b"/>
            <stop offset="58%" stop-color="#d62828"/>
            <stop offset="100%" stop-color="#8c1212"/>
          </radialGradient>
          <linearGradient id="sn-carrot" x1="0%" y1="0%" x2="100%" y2="50%">
            <stop offset="0%" stop-color="#ffb74d"/>
            <stop offset="55%" stop-color="#f97316"/>
            <stop offset="100%" stop-color="#c2410c"/>
          </linearGradient>
          <pattern id="sn-scarf" width="18" height="18" patternUnits="userSpaceOnUse">
            <rect width="6" height="18" fill="#dc2626"/>
            <rect x="6" width="6" height="18" fill="#16a34a"/>
            <rect x="12" width="6" height="18" fill="#ffffff"/>
          </pattern>
        </defs>

        <g class="rig-body">
          <!-- SNOWY FEET / BASE (Squash & bounce for Jumps!) -->
          <g class="rig-legs">
            <g class="rig-leg-left">
              <ellipse cx="104" cy="286" rx="26" ry="15" fill="url(#sn-snow)"/>
            </g>
            <g class="rig-leg-right">
              <ellipse cx="156" cy="286" rx="26" ry="15" fill="url(#sn-snow)"/>
            </g>
          </g>

          <!-- TORSO + SCARF + HEAD + TWIG ARMS (arms painted above snowballs for front clap!) -->
          <g class="rig-torso">
            <!-- Lower Big Snowball -->
            <ellipse cx="130" cy="236" rx="64" ry="56" fill="url(#sn-snow)"/>
            <!-- Middle Snowball -->
            <ellipse cx="130" cy="168" rx="50" ry="44" fill="url(#sn-snow)"/>
            <!-- 3 Glossy Coal Buttons -->
            <circle cx="130" cy="176" r="7" fill="#1e293b"/>
            <circle cx="128" cy="174" r="2.2" fill="rgba(255,255,255,0.55)"/>
            <circle cx="130" cy="204" r="7.5" fill="#1e293b"/>
            <circle cx="128" cy="202" r="2.2" fill="rgba(255,255,255,0.55)"/>
            <circle cx="130" cy="234" r="8" fill="#1e293b"/>
            <circle cx="128" cy="232" r="2.4" fill="rgba(255,255,255,0.55)"/>

            <!-- Fluttering Knitted Scarf Tail -->
            <g class="rig-scarf-tail">
              <path d="M148,136 L172,144 L178,202 Q166,208 154,202 L148,144 Z" fill="url(#sn-scarf)" stroke="#991b1b" stroke-width="1.5"/>
              <path d="M156,202 L156,212 M162,203 L162,213 M168,203 L168,213 M174,202 L174,212" stroke="#dc2626" stroke-width="2.5" stroke-linecap="round"/>
            </g>
            <!-- Scarf Collar Wrap -->
            <path d="M88,128 Q130,146 172,128 Q178,142 168,148 Q130,164 92,148 Q82,142 88,128 Z" fill="url(#sn-scarf)" stroke="#991b1b" stroke-width="1.5"/>

            <!-- HEAD (Pivot at neck: 130,128) -->
            <g class="rig-head">
              <circle cx="130" cy="96" r="41" fill="url(#sn-snow)"/>
              <!-- Rosy cold cheeks -->
              <ellipse cx="104" cy="105" rx="9" ry="5.8" fill="#ff8fa3" opacity="0.55"/>
              <ellipse cx="156" cy="105" rx="9" ry="5.8" fill="#ff8fa3" opacity="0.55"/>
              <!-- Glossy Coal Eyes -->
              <circle cx="115" cy="88" r="6" fill="#0f172a"/>
              <circle cx="113" cy="86" r="2.2" fill="#ffffff"/>
              <circle cx="145" cy="88" r="6" fill="#0f172a"/>
              <circle cx="143" cy="86" r="2.2" fill="#ffffff"/>
              <!-- Happy Wide Smile -->
              <path d="M111,110 Q130,126 149,110" fill="none" stroke="#1e293b" stroke-width="4.5" stroke-linecap="round"/>
              <!-- 3D Carrot Nose -->
              <path d="M126,95 L154,102 L126,108 Q121,101 126,95 Z" fill="url(#sn-carrot)"/>
              <ellipse cx="130" cy="99" rx="3" ry="1.5" fill="rgba(255,255,255,0.45)"/>

              <!-- Knitted Beanie Hat + Pom-Pom -->
              <g class="rig-hat-tip">
                <circle cx="130" cy="24" r="14" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.5"/>
                <path d="M88,68 C92,28 168,28 172,68 Z" fill="url(#sn-red)"/>
                <path d="M96,52 Q130,42 164,52" fill="none" stroke="#ffffff" stroke-width="5" stroke-linecap="round"/>
              </g>
              <path d="M84,65 Q130,52 176,65 Q180,79 170,81 Q130,69 90,81 Q80,79 84,65 Z" fill="url(#sn-red)" stroke="#991b1b" stroke-width="1.5"/>
            </g>

            <!-- Left Wooden Twig Arm (Shoulder: 86,152 -> Elbow: 60,184) -->
            <g class="rig-arm-left">
              <path d="M90,152 L60,184" stroke="#6d4226" stroke-width="11" stroke-linecap="round"/>
              <path d="M90,152 L60,184" stroke="#925b38" stroke-width="4" stroke-linecap="round"/>
              <g class="rig-forearm-left">
                <path d="M60,184 L48,224" stroke="#6d4226" stroke-width="9" stroke-linecap="round"/>
                <path d="M48,224 L36,238 M48,224 L50,242 M48,224 L61,234" stroke="#6d4226" stroke-width="5.5" stroke-linecap="round"/>
              </g>
            </g>

            <!-- Right Wooden Twig Arm (Shoulder: 174,152 -> Elbow: 200,184) -->
            <g class="rig-arm-right">
              <path d="M170,152 L200,184" stroke="#6d4226" stroke-width="11" stroke-linecap="round"/>
              <path d="M170,152 L200,184" stroke="#925b38" stroke-width="4" stroke-linecap="round"/>
              <g class="rig-forearm-right">
                <path d="M200,184 L212,224" stroke="#6d4226" stroke-width="9" stroke-linecap="round"/>
                <path d="M212,224 L224,238 M212,224 L210,242 M212,224 L199,234" stroke="#6d4226" stroke-width="5.5" stroke-linecap="round"/>
              </g>
            </g>

            ${createClapImpactMarkup()}
          </g>
        </g>
      </svg>
    `;
  }

  window.ActionCharacters = {
    createSantaSVG,
    createElfSVG,
    createSnowmanSVG
  };
})();
