// A short sample of what the panda can do. Copy this file to start a new video.
// The text in say() only moves the mouth. For a real voice, put a recording beside this file and set `voice: 'my-voice.wav'`,
// leave out the say() lines, and use startAt(seconds) to start a movement at the right word.
export default {
  width: 1920, height: 1080, fps: 30,
  background: '#cfe3e0',                    // null makes it transparent: a .mov for video editors (add save: ['mov', 'webm'] for both)
  play(panda) {
    panda
      .enterFrom('left', -4.5)
      .say('Hi! Let me show you a project.').sayHello()
      .putLaptopAway()
      .say('A small shop was taking every order by phone.').showPhone().wait(1.6)
      .feel('sad').say('Orders got lost.').shakeHead().finishTalking()
      .feel('thinking').putPropAway().say('So, what would fix that?').finishTalking().wait(0.5)
      .feel('surprised').wait(0.8).feel('calm')
      .say('A simple website, right here.').present('right', 2)
      .say('It does three things. One, two, three.').count(3)
      .say('And it is easy to use.').thumbsUp().nod()
      .showSign('Your project name', 'left').say('Thanks for watching!').finishTalking().wait(0.6)
      .putPropAway().celebrate();
  },
};
