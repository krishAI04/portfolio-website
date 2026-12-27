import test from 'node:test';
import assert from 'node:assert/strict';
import { messageFor, MESSAGES, whatsapp } from './message.js';

test('no answer, an old answer or a strange one still gives a normal message', () => {
  for (const a of [null, undefined, '', 'gone', 'toString', '__proto__']) assert.equal(messageFor(a), 'Hi Krish, I saw your website. I want to talk about my business.');
});
test('the link opens a chat with Krish and carries the whole message', () => {
  for (const a of [null, ...Object.keys(MESSAGES)]) {
    const u = new URL(whatsapp(a));
    assert.equal(u.origin + u.pathname, 'https://wa.me/919039208734');
    assert.equal(u.searchParams.get('text'), messageFor(a));
  }
});
