export type MoodboardItem =
  | {
      type: 'polaroid';
      props: {
        color: string;
        caption: string;
        src?: string;
        srcSet?: string;
        sizes?: string;
        width?: number;
        height?: number;
      };
    }
  | { type: 'stickyNote'; props: { text: string; color: string } };

export const moodboardItems: MoodboardItem[] = [
  {
    type: 'polaroid',
    props: {
      color: '#e8c4c4',
      caption: 'Indigo Blues',
      src: '/src/assets/images/life/indigo.jpeg',
    },
  },
  {
    type: 'polaroid',
    props: {
      color: '#c4d4e8',
      caption: 'Vistara Days',
      src: '/src/assets/images/life/vistara.webp',
    },
  },
  {
    type: 'polaroid',
    props: {
      color: '#d4e8c4',
      caption: 'The Goodbye',
      src: '/src/assets/images/life/airindia.jpeg',
    },
  },
  {
    type: 'polaroid',
    props: {
      color: '#e8d4c4',
      caption: 'head of security',
      src: '/src/assets/images/life/dog.jpeg',
    },
  },
  {
    type: 'polaroid',
    props: { color: '#c4c8e8', caption: 'my escape', src: '/src/assets/images/life/trekking.webp' },
  },
  {
    type: 'polaroid',
    props: { color: '#e8c4d4', caption: 'Coffee', src: '/src/assets/images/life/coffee.jpeg' },
  },
  {
    type: 'polaroid',
    props: { color: '#c4e8d8', caption: 'Travel', src: '/src/assets/images/life/srilanka.jpeg' },
  },
  {
    type: 'polaroid',
    props: {
      color: '#c4d4e8',
      caption: 'Singapore nights',
      src: '/src/assets/images/life/sin.webp',
    },
  },
  {
    type: 'polaroid',
    props: {
      color: '#e8c4c4',
      caption: 'The inspector',
      src: '/src/assets/images/life/cat-photo.webp',
    },
  },
  {
    type: 'polaroid',
    props: {
      color: '#e8d4c4',
      caption: 'Above the clouds',
      src: '/src/assets/images/life/clouds-and-sky.webp',
    },
  },
  {
    type: 'polaroid',
    props: {
      color: '#d4e8c4',
      caption: 'Turtle study',
      src: '/src/assets/images/life/green-turtle.webp',
    },
  },
  {
    type: 'polaroid',
    props: {
      color: '#e8c4d4',
      caption: 'Tiny friend',
      src: '/src/assets/images/life/guinea-pig.webp',
    },
  },
  {
    type: 'polaroid',
    props: {
      color: '#c4c8e8',
      caption: 'Crew days',
      src: '/src/assets/images/life/indigo-crew.webp',
    },
  },
  {
    type: 'polaroid',
    props: {
      color: '#d4c4e8',
      caption: 'Moon study',
      src: '/src/assets/images/life/moon-sky.webp',
    },
  },
  {
    type: 'polaroid',
    props: {
      color: '#c4c8e8',
      caption: 'Night forest',
      src: '/src/assets/images/life/night-sky.webp',
    },
  },
  {
    type: 'polaroid',
    props: {
      color: '#e8d4c4',
      caption: 'Pet shop day',
      src: '/src/assets/images/life/pet-shop.webp',
    },
  },
  {
    type: 'polaroid',
    props: {
      color: '#d4c4e8',
      caption: 'Purple moon',
      src: '/src/assets/images/life/purple-moon.webp',
    },
  },
  {
    type: 'polaroid',
    props: {
      color: '#d4e8c4',
      caption: 'Scaly friend',
      src: '/src/assets/images/life/iguana.webp',
    },
  },
  {
    type: 'polaroid',
    props: { color: '#c4e8d8', caption: 'Snake day', src: '/src/assets/images/life/snake.webp' },
  },
  {
    type: 'polaroid',
    props: {
      color: '#c4d4e8',
      caption: 'Sea turtle',
      src: '/src/assets/images/life/turtles-painting.webp',
    },
  },
];
