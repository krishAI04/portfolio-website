// The answer to "Which one sounds like you?" decides the ready-made WhatsApp message.
export const PHONE = '919039208734';
export const MESSAGES = {
  show: "Hi Krish, customers can't see what we sell. Can you help?",
  look: 'Hi Krish, our work looks better in real life than on our website. Can you help?',
  papers: 'Hi Krish, we make the same papers by hand again and again. Can you help?',
  calls: 'Hi Krish, we forget to call people back. Can you help?',
};
export const messageFor = answer => (Object.hasOwn(MESSAGES, answer ?? '') ? MESSAGES[answer] : 'Hi Krish, I saw your website. I want to talk about my business.');
export const whatsapp = answer => `https://wa.me/${PHONE}?text=${encodeURIComponent(messageFor(answer))}`;
