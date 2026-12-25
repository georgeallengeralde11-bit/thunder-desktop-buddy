// Nine-by-nine pixel icons, stored as rows of blocks.
(() => {
  const T = (globalThis.Thunder ??= {});
  const PATHS = {
    camera: 'M2 1h3v1h-3zM0 2h9v1h-9zM0 3h1v1h-1zM3 3h3v1h-3zM8 3h1v1h-1zM0 4h1v1h-1zM2 4h1v1h-1zM6 4h1v1h-1zM8 4h1v1h-1zM0 5h1v1h-1zM2 5h1v1h-1zM6 5h1v1h-1zM8 5h1v1h-1zM0 6h1v1h-1zM3 6h3v1h-3zM8 6h1v1h-1zM0 7h9v1h-9z',
    note: 'M1 0h1v1h-1zM3 0h1v1h-1zM5 0h1v1h-1zM7 0h1v1h-1zM0 1h9v1h-9zM0 2h1v1h-1zM8 2h1v1h-1zM0 3h1v1h-1zM2 3h5v1h-5zM8 3h1v1h-1zM0 4h1v1h-1zM8 4h1v1h-1zM0 5h1v1h-1zM2 5h5v1h-5zM8 5h1v1h-1zM0 6h1v1h-1zM8 6h1v1h-1zM0 7h1v1h-1zM2 7h3v1h-3zM8 7h1v1h-1zM0 8h9v1h-9z',
    save: 'M1 0h7v1h-7zM1 1h1v1h-1zM7 1h1v1h-1zM1 2h1v1h-1zM7 2h1v1h-1zM1 3h1v1h-1zM7 3h1v1h-1zM1 4h1v1h-1zM7 4h1v1h-1zM1 5h1v1h-1zM4 5h1v1h-1zM7 5h1v1h-1zM1 6h1v1h-1zM3 6h1v1h-1zM5 6h1v1h-1zM7 6h1v1h-1zM1 7h2v1h-2zM6 7h2v1h-2zM1 8h1v1h-1zM7 8h1v1h-1z',
    link: 'M5 0h3v1h-3zM4 1h1v1h-1zM8 1h1v1h-1zM3 2h1v1h-1zM8 2h1v1h-1zM2 3h1v1h-1zM4 3h1v1h-1zM7 3h1v1h-1zM1 4h1v1h-1zM4 4h1v1h-1zM7 4h1v1h-1zM1 5h1v1h-1zM4 5h1v1h-1zM6 5h1v1h-1zM0 6h1v1h-1zM5 6h1v1h-1zM0 7h1v1h-1zM4 7h1v1h-1zM1 8h3v1h-3z',
    clock: 'M2 0h5v1h-5zM1 1h1v1h-1zM7 1h1v1h-1zM0 2h1v1h-1zM4 2h1v1h-1zM8 2h1v1h-1zM0 3h1v1h-1zM4 3h1v1h-1zM8 3h1v1h-1zM0 4h1v1h-1zM4 4h3v1h-3zM8 4h1v1h-1zM0 5h1v1h-1zM8 5h1v1h-1zM0 6h1v1h-1zM8 6h1v1h-1zM1 7h1v1h-1zM7 7h1v1h-1zM2 8h5v1h-5z',
    bag: 'M3 0h3v1h-3zM2 1h1v1h-1zM6 1h1v1h-1zM1 2h7v1h-7zM0 3h1v1h-1zM8 3h1v1h-1zM0 4h1v1h-1zM2 4h5v1h-5zM8 4h1v1h-1zM0 5h3v1h-3zM6 5h3v1h-3zM0 6h1v1h-1zM2 6h5v1h-5zM8 6h1v1h-1zM0 7h1v1h-1zM8 7h1v1h-1zM0 8h9v1h-9z',
    book: 'M0 1h4v1h-4zM5 1h4v1h-4zM0 2h1v1h-1zM4 2h1v1h-1zM8 2h1v1h-1zM0 3h1v1h-1zM4 3h1v1h-1zM8 3h1v1h-1zM0 4h1v1h-1zM4 4h1v1h-1zM8 4h1v1h-1zM0 5h1v1h-1zM4 5h1v1h-1zM8 5h1v1h-1zM0 6h4v1h-4zM5 6h4v1h-4zM3 7h3v1h-3z',
    list: 'M0 1h1v1h-1zM2 1h7v1h-7zM0 3h1v1h-1zM2 3h5v1h-5zM0 5h1v1h-1zM2 5h7v1h-7zM0 7h1v1h-1zM2 7h4v1h-4z',
    gear: 'M3 0h1v1h-1zM5 0h1v1h-1zM1 1h1v1h-1zM3 1h3v1h-3zM7 1h1v1h-1zM2 2h1v1h-1zM6 2h1v1h-1zM0 3h2v1h-2zM7 3h2v1h-2zM1 4h1v1h-1zM7 4h1v1h-1zM0 5h2v1h-2zM7 5h2v1h-2zM2 6h1v1h-1zM6 6h1v1h-1zM1 7h1v1h-1zM3 7h3v1h-3zM7 7h1v1h-1zM3 8h1v1h-1zM5 8h1v1h-1z',
    command: 'M0 0h1v1h-1zM0 1h2v1h-2zM1 2h2v1h-2zM2 3h2v1h-2zM3 4h2v1h-2zM2 5h2v1h-2zM1 6h2v1h-2zM0 7h2v1h-2zM4 7h5v1h-5zM0 8h1v1h-1z',
    calc: 'M0 0h9v1h-9zM0 1h1v1h-1zM8 1h1v1h-1zM0 2h1v1h-1zM2 2h5v1h-5zM8 2h1v1h-1zM0 3h1v1h-1zM8 3h1v1h-1zM0 4h1v1h-1zM2 4h1v1h-1zM4 4h1v1h-1zM6 4h1v1h-1zM8 4h1v1h-1zM0 5h1v1h-1zM8 5h1v1h-1zM0 6h1v1h-1zM2 6h1v1h-1zM4 6h1v1h-1zM6 6h1v1h-1zM8 6h1v1h-1zM0 7h1v1h-1zM8 7h1v1h-1zM0 8h9v1h-9z',
    text: 'M0 0h9v1h-9zM0 1h1v1h-1zM4 1h1v1h-1zM8 1h1v1h-1zM4 2h1v1h-1zM4 3h1v1h-1zM4 4h1v1h-1zM4 5h1v1h-1zM4 6h1v1h-1zM4 7h1v1h-1zM3 8h3v1h-3z',
    qr: 'M0 0h3v1h-3zM4 0h1v1h-1zM6 0h3v1h-3zM0 1h1v1h-1zM2 1h1v1h-1zM6 1h1v1h-1zM8 1h1v1h-1zM0 2h3v1h-3zM4 2h1v1h-1zM6 2h3v1h-3zM4 3h1v1h-1zM0 4h1v1h-1zM2 4h2v1h-2zM5 4h2v1h-2zM8 4h1v1h-1zM0 6h3v1h-3zM4 6h1v1h-1zM6 6h1v1h-1zM8 6h1v1h-1zM0 7h1v1h-1zM2 7h1v1h-1zM5 7h1v1h-1zM0 8h3v1h-3zM4 8h1v1h-1zM6 8h1v1h-1zM8 8h1v1h-1z',
    info: 'M2 0h5v1h-5zM1 1h1v1h-1zM7 1h1v1h-1zM0 2h1v1h-1zM4 2h1v1h-1zM8 2h1v1h-1zM0 3h1v1h-1zM8 3h1v1h-1zM0 4h1v1h-1zM3 4h2v1h-2zM8 4h1v1h-1zM0 5h1v1h-1zM4 5h1v1h-1zM8 5h1v1h-1zM0 6h1v1h-1zM3 6h3v1h-3zM8 6h1v1h-1zM1 7h1v1h-1zM7 7h1v1h-1zM2 8h5v1h-5z',
    target: 'M4 0h1v1h-1zM4 1h1v1h-1zM2 2h5v1h-5zM2 3h1v1h-1zM6 3h1v1h-1zM0 4h3v1h-3zM4 4h1v1h-1zM6 4h3v1h-3zM2 5h1v1h-1zM6 5h1v1h-1zM2 6h5v1h-5zM4 7h1v1h-1zM4 8h1v1h-1z',
    tabs: 'M0 1h6v1h-6zM0 2h1v1h-1zM5 2h1v1h-1zM0 3h1v1h-1zM3 3h6v1h-6zM0 4h1v1h-1zM3 4h1v1h-1zM8 4h1v1h-1zM0 5h1v1h-1zM3 5h1v1h-1zM8 5h1v1h-1zM0 6h4v1h-4zM8 6h1v1h-1zM3 7h1v1h-1zM8 7h1v1h-1zM3 8h6v1h-6z',
    photo: 'M0 0h9v1h-9zM0 1h1v1h-1zM8 1h1v1h-1zM0 2h1v1h-1zM2 2h2v1h-2zM8 2h1v1h-1zM0 3h1v1h-1zM2 3h2v1h-2zM6 3h1v1h-1zM8 3h1v1h-1zM0 4h1v1h-1zM5 4h3v1h-3zM0 5h1v1h-1zM2 5h1v1h-1zM4 5h5v1h-5zM0 6h1v1h-1zM2 6h7v1h-7zM0 7h1v1h-1zM8 7h1v1h-1zM0 8h9v1h-9z',
    star: 'M4 0h1v1h-1zM4 1h1v1h-1zM3 2h3v1h-3zM0 3h9v1h-9zM1 4h7v1h-7zM2 5h5v1h-5zM2 6h5v1h-5zM1 7h2v1h-2zM6 7h2v1h-2zM1 8h1v1h-1zM7 8h1v1h-1z',
    up: 'M4 1h1v1h-1zM3 2h3v1h-3zM2 3h1v1h-1zM4 3h1v1h-1zM6 3h1v1h-1zM1 4h1v1h-1zM4 4h1v1h-1zM7 4h1v1h-1zM4 5h1v1h-1zM4 6h1v1h-1zM4 7h1v1h-1z',
    down: 'M4 1h1v1h-1zM4 2h1v1h-1zM4 3h1v1h-1zM1 4h1v1h-1zM4 4h1v1h-1zM7 4h1v1h-1zM2 5h1v1h-1zM4 5h1v1h-1zM6 5h1v1h-1zM3 6h3v1h-3zM4 7h1v1h-1z',
    eye: 'M2 1h5v1h-5zM1 2h1v1h-1zM7 2h1v1h-1zM0 3h1v1h-1zM4 3h1v1h-1zM8 3h1v1h-1zM0 4h1v1h-1zM3 4h3v1h-3zM8 4h1v1h-1zM0 5h1v1h-1zM4 5h1v1h-1zM8 5h1v1h-1zM1 6h1v1h-1zM7 6h1v1h-1zM2 7h5v1h-5z',
    moon: 'M3 0h3v1h-3zM2 1h2v1h-2zM1 2h2v1h-2zM1 3h2v1h-2zM1 4h2v1h-2zM1 5h2v1h-2zM8 5h1v1h-1zM2 6h2v1h-2zM7 6h2v1h-2zM3 7h5v1h-5zM4 8h3v1h-3z',
    close: 'M1 1h1v1h-1zM7 1h1v1h-1zM2 2h1v1h-1zM6 2h1v1h-1zM3 3h1v1h-1zM5 3h1v1h-1zM4 4h1v1h-1zM3 5h1v1h-1zM5 5h1v1h-1zM2 6h1v1h-1zM6 6h1v1h-1zM1 7h1v1h-1zM7 7h1v1h-1z',
    heart: 'M1 1h2v1h-2zM6 1h2v1h-2zM0 2h4v1h-4zM5 2h4v1h-4zM0 3h9v1h-9zM0 4h9v1h-9zM1 5h7v1h-7zM2 6h5v1h-5zM3 7h3v1h-3zM4 8h1v1h-1z',
    copy: 'M0 0h6v1h-6zM0 1h1v1h-1zM5 1h1v1h-1zM0 2h1v1h-1zM3 2h6v1h-6zM0 3h1v1h-1zM3 3h1v1h-1zM8 3h1v1h-1zM0 4h1v1h-1zM3 4h1v1h-1zM8 4h1v1h-1zM0 5h1v1h-1zM3 5h1v1h-1zM8 5h1v1h-1zM0 6h4v1h-4zM8 6h1v1h-1zM3 7h1v1h-1zM8 7h1v1h-1zM3 8h6v1h-6z',
    trash: 'M3 0h3v1h-3zM0 1h9v1h-9zM1 2h1v1h-1zM7 2h1v1h-1zM1 3h1v1h-1zM3 3h1v1h-1zM5 3h1v1h-1zM7 3h1v1h-1zM1 4h1v1h-1zM3 4h1v1h-1zM5 4h1v1h-1zM7 4h1v1h-1zM1 5h1v1h-1zM3 5h1v1h-1zM5 5h1v1h-1zM7 5h1v1h-1zM1 6h1v1h-1zM3 6h1v1h-1zM5 6h1v1h-1zM7 6h1v1h-1zM1 7h1v1h-1zM7 7h1v1h-1zM1 8h7v1h-7z',
    open: 'M5 0h4v1h-4zM7 1h2v1h-2zM6 2h1v1h-1zM8 2h1v1h-1zM0 3h5v1h-5zM6 3h1v1h-1zM8 3h1v1h-1zM0 4h1v1h-1zM5 4h1v1h-1zM0 5h1v1h-1zM4 5h1v1h-1zM6 5h1v1h-1zM0 6h1v1h-1zM6 6h1v1h-1zM0 7h1v1h-1zM6 7h1v1h-1zM0 8h7v1h-7z',
    search: 'M2 0h4v1h-4zM1 1h1v1h-1zM6 1h1v1h-1zM0 2h1v1h-1zM7 2h1v1h-1zM0 3h1v1h-1zM7 3h1v1h-1zM0 4h1v1h-1zM7 4h1v1h-1zM1 5h1v1h-1zM6 5h1v1h-1zM2 6h5v1h-5zM7 7h2v1h-2zM8 8h1v1h-1z',
    pen: 'M6 0h2v1h-2zM5 1h1v1h-1zM8 1h1v1h-1zM4 2h1v1h-1zM7 2h1v1h-1zM3 3h1v1h-1zM6 3h1v1h-1zM2 4h1v1h-1zM5 4h1v1h-1zM1 5h1v1h-1zM4 5h1v1h-1zM1 6h1v1h-1zM3 6h1v1h-1zM1 7h2v1h-2zM0 8h1v1h-1z',
    tall: 'M1 0h5v1h-5zM1 1h1v1h-1zM5 1h1v1h-1zM1 2h1v1h-1zM3 2h1v1h-1zM5 2h1v1h-1zM7 2h1v1h-1zM1 3h1v1h-1zM5 3h1v1h-1zM7 3h1v1h-1zM1 4h1v1h-1zM3 4h1v1h-1zM5 4h1v1h-1zM7 4h1v1h-1zM1 5h1v1h-1zM5 5h1v1h-1zM7 5h1v1h-1zM1 6h1v1h-1zM3 6h1v1h-1zM5 6h4v1h-4zM1 7h1v1h-1zM5 7h1v1h-1zM7 7h1v1h-1zM1 8h5v1h-5z',
    crop: 'M2 0h1v1h-1zM2 1h1v1h-1zM0 2h7v1h-7zM2 3h1v1h-1zM6 3h1v1h-1zM2 4h1v1h-1zM6 4h1v1h-1zM2 5h1v1h-1zM6 5h1v1h-1zM2 6h7v1h-7zM6 7h1v1h-1zM6 8h1v1h-1z',
    undo: 'M3 0h1v1h-1zM2 1h2v1h-2zM1 2h7v1h-7zM2 3h2v1h-2zM8 3h1v1h-1zM3 4h1v1h-1zM8 4h1v1h-1zM8 5h1v1h-1zM7 6h1v1h-1zM2 7h5v1h-5z',
    redo: 'M5 0h1v1h-1zM5 1h2v1h-2zM1 2h7v1h-7zM0 3h1v1h-1zM5 3h2v1h-2zM0 4h1v1h-1zM5 4h1v1h-1zM0 5h1v1h-1zM1 6h1v1h-1zM2 7h5v1h-5z',
    mark: 'M5 0h3v1h-3zM4 1h1v1h-1zM8 1h1v1h-1zM3 2h1v1h-1zM8 2h1v1h-1zM2 3h1v1h-1zM7 3h1v1h-1zM1 4h1v1h-1zM6 4h1v1h-1zM1 5h2v1h-2zM5 5h1v1h-1zM1 6h4v1h-4zM0 8h9v1h-9z',
    arrow: 'M4 0h5v1h-5zM6 1h3v1h-3zM5 2h1v1h-1zM7 2h2v1h-2zM4 3h1v1h-1zM8 3h1v1h-1zM3 4h1v1h-1zM8 4h1v1h-1zM2 5h1v1h-1zM1 6h1v1h-1zM0 7h1v1h-1z',
    plus: 'M4 1h1v1h-1zM4 2h1v1h-1zM4 3h1v1h-1zM1 4h7v1h-7zM4 5h1v1h-1zM4 6h1v1h-1zM4 7h1v1h-1z',
    speak: 'M4 0h1v1h-1zM3 1h2v1h-2zM7 1h1v1h-1zM0 2h4v1h-4zM7 2h1v1h-1zM0 3h1v1h-1zM3 3h1v1h-1zM5 3h1v1h-1zM8 3h1v1h-1zM0 4h1v1h-1zM3 4h1v1h-1zM5 4h1v1h-1zM8 4h1v1h-1zM0 5h1v1h-1zM3 5h1v1h-1zM5 5h1v1h-1zM8 5h1v1h-1zM0 6h4v1h-4zM7 6h1v1h-1zM3 7h2v1h-2zM7 7h1v1h-1zM4 8h1v1h-1z',
    hand: 'M3 0h1v1h-1zM5 0h1v1h-1zM1 1h1v1h-1zM3 1h1v1h-1zM5 1h1v1h-1zM7 1h1v1h-1zM1 2h1v1h-1zM3 2h1v1h-1zM5 2h1v1h-1zM7 2h1v1h-1zM1 3h1v1h-1zM3 3h1v1h-1zM5 3h1v1h-1zM7 3h1v1h-1zM1 4h1v1h-1zM2 4h1v1h-1zM3 4h1v1h-1zM4 4h1v1h-1zM5 4h1v1h-1zM6 4h1v1h-1zM7 4h1v1h-1zM0 5h1v1h-1zM2 5h1v1h-1zM3 5h1v1h-1zM4 5h1v1h-1zM5 5h1v1h-1zM6 5h1v1h-1zM7 5h1v1h-1zM0 6h1v1h-1zM1 6h1v1h-1zM2 6h1v1h-1zM3 6h1v1h-1zM4 6h1v1h-1zM5 6h1v1h-1zM6 6h1v1h-1zM7 6h1v1h-1zM1 7h1v1h-1zM2 7h1v1h-1zM3 7h1v1h-1zM4 7h1v1h-1zM5 7h1v1h-1zM6 7h1v1h-1zM7 7h1v1h-1zM2 8h1v1h-1zM3 8h1v1h-1zM4 8h1v1h-1zM5 8h1v1h-1zM6 8h1v1h-1z',
    music: 'M3 0h1v1h-1zM4 0h1v1h-1zM5 0h1v1h-1zM6 0h1v1h-1zM7 0h1v1h-1zM8 0h1v1h-1zM3 1h1v1h-1zM4 1h1v1h-1zM5 1h1v1h-1zM6 1h1v1h-1zM7 1h1v1h-1zM8 1h1v1h-1zM3 2h1v1h-1zM8 2h1v1h-1zM3 3h1v1h-1zM8 3h1v1h-1zM3 4h1v1h-1zM8 4h1v1h-1zM1 5h1v1h-1zM2 5h1v1h-1zM3 5h1v1h-1zM6 5h1v1h-1zM7 5h1v1h-1zM8 5h1v1h-1zM0 6h1v1h-1zM1 6h1v1h-1zM2 6h1v1h-1zM3 6h1v1h-1zM5 6h1v1h-1zM6 6h1v1h-1zM7 6h1v1h-1zM8 6h1v1h-1zM0 7h1v1h-1zM1 7h1v1h-1zM2 7h1v1h-1zM3 7h1v1h-1zM5 7h1v1h-1zM6 7h1v1h-1zM7 7h1v1h-1zM8 7h1v1h-1zM1 8h1v1h-1zM2 8h1v1h-1zM6 8h1v1h-1zM7 8h1v1h-1z',
    cookie: 'M2 0h1v1h-1zM3 0h1v1h-1zM4 0h1v1h-1zM5 0h1v1h-1zM1 1h1v1h-1zM6 1h1v1h-1zM0 2h1v1h-1zM3 2h1v1h-1zM7 2h1v1h-1zM8 2h1v1h-1zM0 3h1v1h-1zM5 3h1v1h-1zM8 3h1v1h-1zM0 4h1v1h-1zM2 4h1v1h-1zM8 4h1v1h-1zM0 5h1v1h-1zM5 5h1v1h-1zM8 5h1v1h-1zM0 6h1v1h-1zM3 6h1v1h-1zM8 6h1v1h-1zM1 7h1v1h-1zM6 7h1v1h-1zM7 7h1v1h-1zM2 8h1v1h-1zM3 8h1v1h-1zM4 8h1v1h-1zM5 8h1v1h-1z',
    game: 'M1 1h7v1h-7zM0 2h9v1h-9zM0 3h2v1h-2zM3 3h2v1h-2zM6 3h1v1h-1zM8 3h1v1h-1zM0 4h1v1h-1zM4 4h5v1h-5zM0 5h2v1h-2zM3 5h2v1h-2zM6 5h1v1h-1zM8 5h1v1h-1zM0 6h9v1h-9zM0 7h2v1h-2zM7 7h2v1h-2zM0 8h1v1h-1zM8 8h1v1h-1z',
    gift: 'M1 0h2v1h-2zM6 0h2v1h-2zM0 1h1v1h-1zM3 1h1v1h-1zM5 1h1v1h-1zM8 1h1v1h-1zM1 2h2v1h-2zM4 2h1v1h-1zM6 2h2v1h-2zM0 3h9v1h-9zM0 4h1v1h-1zM4 4h1v1h-1zM8 4h1v1h-1zM0 5h9v1h-9zM0 6h1v1h-1zM4 6h1v1h-1zM8 6h1v1h-1zM0 7h1v1h-1zM4 7h1v1h-1zM8 7h1v1h-1zM0 8h9v1h-9z',
    lock: 'M2 0h5v1h-5zM1 1h2v1h-2zM6 1h2v1h-2zM1 2h1v1h-1zM7 2h1v1h-1zM0 3h9v1h-9zM0 4h4v1h-4zM5 4h4v1h-4zM0 5h3v1h-3zM6 5h3v1h-3zM0 6h4v1h-4zM5 6h4v1h-4zM0 7h4v1h-4zM5 7h4v1h-4zM0 8h9v1h-9z',
    scissors: 'M0 0h1v1h-1zM8 0h1v1h-1zM0 1h2v1h-2zM7 1h2v1h-2zM1 2h2v1h-2zM6 2h2v1h-2zM2 3h2v1h-2zM5 3h2v1h-2zM3 4h3v1h-3zM1 5h2v1h-2zM4 5h1v1h-1zM6 5h2v1h-2zM0 6h1v1h-1zM3 6h1v1h-1zM5 6h1v1h-1zM8 6h1v1h-1zM0 7h1v1h-1zM3 7h1v1h-1zM5 7h1v1h-1zM8 7h1v1h-1zM1 8h2v1h-2zM6 8h2v1h-2z',
    grid: 'M2 0h1v1h-1zM6 0h1v1h-1zM2 1h1v1h-1zM6 1h1v1h-1zM0 2h9v1h-9zM2 3h1v1h-1zM6 3h1v1h-1zM2 4h1v1h-1zM6 4h1v1h-1zM2 5h1v1h-1zM6 5h1v1h-1zM0 6h9v1h-9zM2 7h1v1h-1zM6 7h1v1h-1zM2 8h1v1h-1zM6 8h1v1h-1z',
    wand: 'M7 0h1v1h-1zM2 1h1v1h-1zM6 1h3v1h-3zM5 2h1v1h-1zM7 2h1v1h-1zM4 3h2v1h-2zM3 4h2v1h-2zM8 4h1v1h-1zM2 5h2v1h-2zM1 6h2v1h-2zM6 6h1v1h-1zM0 7h2v1h-2zM0 8h1v1h-1z',
    juggle: 'M3 0h2v1h-2zM3 1h2v1h-2zM0 3h2v1h-2zM7 3h2v1h-2zM0 4h2v1h-2zM7 4h2v1h-2zM1 6h1v1h-1zM7 6h1v1h-1zM1 7h2v1h-2zM6 7h2v1h-2zM2 8h2v1h-2zM5 8h2v1h-2z',
    people: 'M1 0h2v1h-2zM6 0h2v1h-2zM1 1h2v1h-2zM6 1h2v1h-2zM0 3h4v1h-4zM5 3h4v1h-4zM0 4h4v1h-4zM5 4h4v1h-4zM0 5h4v1h-4zM5 5h4v1h-4zM0 6h4v1h-4zM5 6h4v1h-4zM1 7h2v1h-2zM6 7h2v1h-2zM1 8h2v1h-2zM6 8h2v1h-2z',
    folder: 'M0 1h4v1h-4zM0 2h1v1h-1zM4 2h5v1h-5zM0 3h1v1h-1zM8 3h1v1h-1zM0 4h1v1h-1zM8 4h1v1h-1zM0 5h1v1h-1zM8 5h1v1h-1zM0 6h1v1h-1zM8 6h1v1h-1zM0 7h9v1h-9z',
  };
  T.icon = (name, size = 18) => {
    const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), path = document.createElementNS(NS, 'path');
    for (const [k, v] of Object.entries({ viewBox: '0 0 9 9', width: size, height: size, 'aria-hidden': 'true', 'shape-rendering': 'crispEdges', fill: 'currentColor' })) svg.setAttribute(k, v);
    path.setAttribute('d', PATHS[name] ?? PATHS.star); svg.append(path);
    return svg;
  };
})();
