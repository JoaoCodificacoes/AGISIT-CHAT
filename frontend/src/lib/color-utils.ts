// lib/colorUtils.ts

const USER_COLORS = [
    'bg-red-500 text-white',
    'bg-green-500 text-white',
    'bg-sky-500 text-white',
    'bg-orange-500 text-white',
    'bg-indigo-500 text-white',
    'bg-violet-500 text-white',
    'bg-pink-500 text-white',
];


export function getUserColor(userId: number): string {
    const index = userId % USER_COLORS.length;
    return USER_COLORS[index];
}