// The two shot lists. kind: photo | video | both (photo then video) | slowmo (native camera)
// tags decide the album: Luxury wins, then Dating, else Content.
window.SHOTS = {
  me: [
    { code: '1', name: 'The laugh', dir: 'Face at eye level, open shade, a real laugh. Take a few.', tags: ['Dating'], kind: 'photo' },
    { code: '2', name: 'Head to toe', dir: 'Full body. Phone at hip height, tilted slightly up. Weight on one leg.', tags: ['Dating'], kind: 'photo' },
    { code: '3', name: 'Mid-moment', dir: 'Doing something here. Not looking at the camera.', tags: ['Dating', 'Content'], kind: 'photo' },
    { code: '4', name: 'Over the shoulder', dir: 'Walk away, look back. Hair moving if you can.', tags: ['Dating', 'Content'], kind: 'slowmo' },
    { code: '5', name: 'Golden face', dir: 'Face toward the low sun. Eyes half closed.', tags: ['Dating'], kind: 'photo' },
    { code: '6', name: 'Hands and rings', dir: 'Hands only. A glass, jewellery, silk, a key.', tags: ['Luxury'], kind: 'photo', anon: true },
    { code: '7', name: 'Legs and heels', dir: 'Crop at the hip. Marble, sand, sheets or a step.', tags: ['Luxury'], kind: 'photo', anon: true },
    { code: '8', name: 'Silhouette', dir: 'Back to the light. Body as a shape, no detail.', tags: ['Luxury', 'Content'], kind: 'photo', anon: true },
    { code: '9', name: 'Faceless mirror', dir: 'Phone covers your face. No room numbers, logos or views.', tags: ['Luxury'], kind: 'photo', anon: true },
    { code: '10', name: 'Walking in', dir: 'Prop the phone. Walk into the scene from behind it.', tags: ['Content'], kind: 'video', secs: 8 },
    { code: '11', name: 'Reflection', dir: 'Window, puddle or glass. You as a ghost in the frame.', tags: ['Content'], kind: 'photo' },
    { code: '12', name: 'The page', dir: 'Pen on paper, face cropped. Top-down or side on.', tags: ['Content'], kind: 'both', secs: 10 }
  ],
  scene: [
    { code: 'C', name: 'Close', dir: 'Detail and texture. Fill the frame with one thing.', tags: ['CHAMP'], kind: 'photo' },
    { code: 'H', name: 'Hands', dir: 'Your hands doing something here. POV.', tags: ['CHAMP'], kind: 'video', secs: 10 },
    { code: 'A', name: 'Action', dir: 'Medium shot. Something happening: a waiter, a wave, a stranger.', tags: ['CHAMP'], kind: 'video', secs: 10 },
    { code: 'M', name: 'Motion', dir: 'Walk past something, or let something cross a still frame.', tags: ['CHAMP'], kind: 'video', secs: 10 },
    { code: 'P', name: 'Panorama', dir: 'Wide. Set the scene. Hold dead still.', tags: ['CHAMP'], kind: 'video', secs: 10 },
    { code: 'L', name: 'Light', dir: 'Golden hour, a shadow, a reflection. Shoot toward it.', tags: ['Vibe'], kind: 'both', secs: 10 },
    { code: 'T', name: 'Texture', dir: 'Stone, sand, linen, paper. Touching distance.', tags: ['Vibe'], kind: 'photo' },
    { code: 'K', name: 'Making', dir: 'Hands making or holding something. Slow and deliberate.', tags: ['Vibe'], kind: 'slowmo' },
    { code: 'W', name: 'Writing', dir: 'A journal, a sketch, a line of poetry. Top-down.', tags: ['Vibe', 'Content'], kind: 'both', secs: 10 },
    { code: 'X', name: 'Mysterious luxury', dir: 'Silk, glass, a key, a dark doorway. Low light, no faces.', tags: ['Vibe', 'Luxury'], kind: 'photo', anon: true },
    { code: 'S', name: 'Negative space', dir: 'One small subject, lots of empty. Room for words.', tags: ['Vibe', 'Content'], kind: 'both', secs: 10 },
    { code: 'B', name: 'Bright and cute', dir: 'Colour, sweets, signs, tiny things. Flat light.', tags: ['Vibe'], kind: 'photo' }
  ]
};
