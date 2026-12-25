// What the buddy says now and then. One line each, so they are easy to add to or change.
(() => {
  const T = (globalThis.Thunder ??= {});
  const list = (text) => text.trim().split('\n').map((l) => l.trim()).filter(Boolean);
  T.CHEERS = list(`
    Small steps still move you forward.
    Start with the easy part. The rest gets lighter.
    You have solved harder things than this.
    Done is better than perfect today.
    One thing at a time. That is plenty.
    You are allowed to go slowly.
    Five focused minutes can change a whole afternoon.
    Your effort counts, even when nobody sees it.
    A messy first try is still a first try.
    Take a breath. You have got this.
    Progress is quiet most of the time.
    You do not need to feel ready to begin.
    Every expert was once confused by this too.
    Rest is part of the work.
    Finish one small thing and enjoy it.
    You can always begin again. Even right now.
    What you did yesterday made today easier.
    Being kind to yourself is not slacking off.
    The hardest part is often opening the file.
    You are closer than you were an hour ago.
    Mistakes are how your brain takes notes.
    Try the next step, not the whole staircase.
    Slow and steady suits you.
    It is fine to ask for help. Smart, even.
    I am cheering for you from down here.
    You make this look easier than it is.
    Somebody will be glad you did this.
    You can do hard things, one line at a time.
    Curiosity will get you further than worry.
    Look how much you have already figured out.
    A short break can be the fastest way forward.
    Your pace is a good pace.
    The next good idea may be one page away.
    You showed up. That matters.
    Leave a little energy for yourself today.
    If it is stuck, try it from the other end.
    Big things are just small things in a row.
    Your best changes from day to day, and that is fine.
    Keep going. I will keep you company.
    You are doing better than you think.
    Clear one thing off the list and see how it feels.
    Not every day has to be a big day.
    Today only needs a little of you, not all of you.
    One more try might be the one.
    You have a good head for this.
    Trust the work you have already put in.
    Pick the task you keep avoiding. Give it ten minutes.
    You are allowed to be proud of small wins.
    Nobody gets it right every time.
    Sit up, drop your shoulders, and carry on.
    Good work often looks boring from the outside.
    A pause is not the same as giving up.
    Your ideas deserve a proper try.
    Make it work first. Make it pretty later.
    You are learning, even when it feels slow.
    Say no to one thing and yes to what matters.
    Today's effort is a gift to next week's you.
    The first ten minutes are the steepest.
    You do not have to do it all today.
    Keep the promise you made to yourself.
    There is more than one right way to do this.
    I like how you keep at it.
    Turn the big worry into one small question.
    You are building something, bit by bit.
    Even a slow river gets to the sea.
    Tidy desk or messy desk, you can do this.
    Somewhere, someone needs exactly what you know.
    Let good enough be good enough this time.
    Your patience is paying off.
    Try, look, fix, repeat. That is the whole trick.
    You have handled every tough day so far.
    A clear next step beats a perfect plan.
    Look away from the screen for a moment. Then carry on.
    What feels heavy now will feel ordinary later.
    You bring something nobody else does.
    Give the boring bit a song and a timer.
    Be as patient with yourself as you are with friends.
    It does not have to be fast to be good.
    You can change your mind. That is thinking.
    Write it down and let your head rest.
    Every page you read stays with you a little.
    The work is easier once you are in it.
    You do not need permission to do well.
    You are one decision away from getting unstuck.
    Even Mondays run out of hours.
    Trying again counts as courage.
    Your focus is a muscle. You just used it.
    Leave this place a little better than you found it.
    Good questions are half the answer.
    Do the next right thing. Then the next.
    You can be new at something and still be good for the job.
    Celebrate before you move on to the next one.
    Someone learned from you without telling you.
    There is still time to make today count.
    Your future self is already saying thank you.
    Little by little is still a way to finish.
    Do it scared, do it tired, or do it tomorrow. All are allowed.
    Hold on to the reason you started.
    You are the kind of person who finishes things.
    Skip the doubt. Try the draft.
    Ten calm minutes beat an hour of rushing.
    Nothing you learn is wasted.
    Go on, surprise yourself.
    Keep the good parts and fix the rest.
    A little order goes a long way.
    You are braver than your to-do list.
    Work with the energy you have, not the energy you wish for.
    The blank page is only blank until the first word.
    You have earned a stretch.
    Let the small stuff be small.
    There is a kind way to do this. You will find it.
    The view gets better as you climb. I should know.
    One honest hour is a good hour.
    Your work has your name on it, and that is a good thing.
    You can pause the noise and pick one thing.
    If plan A fails, there are 25 letters left.
    Close a tab. Feel lighter.
    You are not behind. You are on your way.
    Doing it badly is how you get to doing it well.
    Today is a fine day to finish something.
    Your voice belongs in the room.
    A walk around the block has solved many problems.
    You are allowed to enjoy this.
    Keep it simple. Simple is strong.
    Good things are growing where you cannot see them yet.
    Give yourself the advice you would give a friend.
    That thing you are worried about? One step at a time.
    You have more tools than you think.
    Every no brings you nearer to a yes.
    The storm passes. It always does.
    Make a tiny start and let it grow.
    Your attention is precious. Spend it well.
    It is okay if today is a maintenance day.
    You kept going when it was dull. That is rare.
    Practice looks like repeating yourself. That is the point.
    Kindness is never wasted time.
    You are not the only one finding this hard.
    A calm mind reads faster.
    Put the phone down. I will watch it for you.
    You can take the long way and still arrive.
    Focus on what you can move. Let the rest sit.
    Something you did this week helped somebody.
    A fresh look tomorrow is also a plan.
    Try the version that takes five minutes.
    You are steady, and steady wins.
    Leave room for a good surprise.
    You have come a long way from day one.
    There is no wrong place to begin.
    Your questions make things better.
    Even the longest list has a last item.
    The effort is yours to keep, whatever the result.
    Being careful is a kind of talent.
    It is just a draft. Drafts are allowed to wobble.
    You can be tired and still be proud.
    Look at you, turning coffee into progress.
    Learn a little, use a little, share a little.
    What would make the next hour easier? Do that first.
    You do not have to win the day. Just take part in it.
    Hard now, handy later.
    Give today one good thing.
    You are good company, you know.
    A plan with a gap in it is still a plan.
    Success is mostly coming back to the desk.
    Unclench your jaw. Carry on, champion.
    Break it into pieces small enough to smile at.
    You will thank yourself for starting.
    Not knowing yet is a fine place to stand.
    Your work does not need to be loud to matter.
    There is always one small thing you can improve.
    You have a gift for getting back up.
    Take pride in the parts nobody will notice.
    Think of the last time you thought you could not. You did.
    Let yourself be a beginner.
    One clear sentence can save an hour.
    You and I make a decent team.
    The mountain is made of small stones.
    Your energy will come back. It always has.
    Check the facts, then trust yourself.
    Do less, but do it with care.
    Good days are built, not found.
    Try being on your own side today.
    You already have the first piece.
    Finish line first, polish second.
    Quiet effort adds up loudly.
    The right moment is often a slightly awkward one.
    You are allowed to change the plan.
    Your work is somebody's helpful surprise.
    Listen first, then shine.
    A bad hour is not a bad day.
    Set it down for a minute. It will still be there.
    You can lead with kindness and still be clear.
    Patience now, party later.
    What you repeat, you become. Keep repeating the good bits.
    You have survived every meeting so far.
    Each time you explain something, you understand it better.
    A tiny bit of courage is enough.
    It gets easier once you name the problem.
    Your work can be serious without you being serious all day.
    Ship the small version.
    You are growing, even on slow days.
    The best time to rest is before you have to.
    Stay curious. It suits you.
    Good notes are a kindness to yourself.
    Nobody ever regretted a tidy finish.
    Your mind did a lot today. Be nice to it.
    Every small fix is a real fix.
    You can do this with your eyes open and your shoulders down.
    If you are lost, go back to the last thing that made sense.
    Your best idea might come while you are doing nothing.
    You have permission to make it fun.
    There is strength in saying "I will find out".
    Your kindness today will travel further than you see.
    A little progress is still a yes.
    You turned up with a full head and did it anyway.
    Make room for the thing you love, even ten minutes.
    You can be both gentle and unstoppable.
    Every sentence you write teaches the next one.
    Today's hard part will be tomorrow's warm-up.
    Look for the lever, not the bigger hammer.
    You do not have to carry it all at once.
    Someone out there is glad you exist. So am I.
    One good habit is worth ten big plans.
    You have got more patience than this problem has.
    Finish the sip, then finish the task.
    A clear desk, a clear page, a clear next step.
    You are allowed to be excellent and unhurried.
    Keep the door open for luck by turning up.
    The best view of the problem is from one step back.
    You have done enough to be proud of already.
    Do what you can. Then let it be enough.
    Hello from your smallest fan.
    Life is not a race. I nap constantly and I am fine.
    You are the main character of this browser.
    I believe in you. I have very big eyes, so I see a lot.
  `);

  // Each group shares its answers: [button, what the buddy says back]. "write" opens a note with the question on it.
  const same = (answers, text) => list(text).map((ask) => ({ ask, answers }));
  T.QUESTIONS = [
    ...same([['Yes', 'Lovely. Your buddy approves.'], ['Not yet', 'Now could be a good moment. I will be right here.']], `
      Have you had some water in the last hour?
      Have you stretched your back today?
      Have you looked out of a window today?
      Have you eaten something good today?
      Have you thanked someone today?
      Have you laughed today?
      Have you stood up in the last hour?
      Have you finished one small thing today?
      Have you rested your eyes lately?
      Have you had a real break today?
      Have you been outside today?
      Have you learned something new today?
      Have you said something nice to yourself today?
      Have you backed up the thing you would hate to lose?
      Have you messaged someone you like today?
      Have you moved your shoulders in the last while?
      Have you picked your one important thing for today?
      Have you listened to a song you love today?
      Have you done something just for fun this week?
      Have you written down that thing you keep trying to remember?
      Have you closed the tabs you do not need?
      Have you taken three slow breaths today?
      Have you made plans for something you will enjoy?
      Have you told someone they did a good job this week?
      Have you given your hands a rest from typing?
    `),
    ...same([['Good', 'Happy to hear it!'], ['So-so', 'That is allowed. Small steps from here.'], ['Hard', 'I am sorry. Be gentle with yourself. I am here.']], `
      How is your day going so far?
      How is your energy right now?
      How did you sleep last night?
      How is the thing you are working on?
      How has this week treated you?
      How are you feeling about today's list?
      How is your focus at the moment?
      How is your mood compared with this time yesterday?
      How did your last meeting or chat go?
      How comfortable is your chair right now?
      How are you, really?
      How is your inbox behaving?
      How was the last hour?
      How is the balance between work and rest this week?
      How are your eyes doing?
    `),
    ...list(`
      Tea or coffee?|Tea|Coffee
      Early bird or night owl?|Early bird|Night owl
      Beach or mountains?|Beach|Mountains
      Music or silence while you work?|Music|Silence
      Sweet or salty?|Sweet|Salty
      Paper notes or typed notes?|Paper|Typed
      Rain or sunshine?|Rain|Sunshine
      Big task first or small task first?|Big|Small
      Books or films?|Books|Films
      Call or message?|Call|Message
      Summer or winter?|Summer|Winter
      Pancakes or waffles?|Pancakes|Waffles
      Plan it or wing it?|Plan it|Wing it
      City or countryside?|City|Countryside
      Cook at home or eat out?|Cook|Eat out
      Window seat or aisle seat?|Window|Aisle
      Dogs, cats or frogs?|Dogs|Cats|Frogs
      Ten tabs or a hundred tabs?|Ten|A hundred
      Teach something or learn something?|Teach|Learn
      Quiet weekend or busy weekend?|Quiet|Busy
      Train or plane?|Train|Plane
      Light mode or dark mode?|Light|Dark
      Morning shower or evening shower?|Morning|Evening
      Comedy or mystery?|Comedy|Mystery
      Bread or rice?|Bread|Rice
      Alone time or people time today?|Alone|People
      Walk or nap?|Walk|Nap
      Stars or sunsets?|Stars|Sunsets
      Board games or video games?|Board|Video
      Hot soup or cold salad?|Soup|Salad
      Would you rather fly or be invisible?|Fly|Be invisible
      Would you rather visit the past or the future?|Past|Future
      Would you rather talk to animals or speak every language?|Animals|Languages
      Should I climb something tall or take a nap?|Climb|Nap
      Do you finish books you do not like?|Always|Never
      Do you make your bed in the morning?|Yes|Not a chance
      Do you name your files properly?|Of course|final_final_2
      Pizza with pineapple: yes or no?|Yes|No
      One long break or many short ones?|One long|Many short
      Do you read the last page first?|Sometimes|Never!
    `).map((l) => { const [ask, ...labels] = l.split('|'), back = ['Good pick!', 'Ooh, I had a feeling you would say that.', 'Noted. I will remember that until my next nap.']; return { ask, answers: labels.map((label, i) => [label, back[(ask.length + i) % back.length]]) }; }),
    ...same([['Write it down', 'write'], ['Just thinking', 'Thinking counts. Take your time.']], `
      What is the one thing you want to finish today?
      What made you smile most recently?
      What are you looking forward to?
      What would make tomorrow easier?
      What is something you are proud of this week?
      Who could use a kind message from you?
      What is the smallest next step?
      What are you grateful for right now?
      What have you been putting off, and why?
      What did you learn this week?
      What would you do with one free hour?
      What is taking more energy than it should?
      What is one thing you could say no to?
      What would you tell a friend in your place?
      What is a question you wish someone would ask you?
      What is working well at the moment?
      What would "good enough" look like today?
      What idea keeps coming back to you?
      Who taught you something you still use?
      What is one thing you want to remember about today?
      What could you ask for help with?
      What is something new you would like to try?
      What helps you when you feel stuck?
      What would you like to be better at by next month?
      What is the best advice you have ever been given?
      What would make your workspace nicer?
      Which habit has helped you the most?
      What is a place you would love to visit?
      What did you love doing as a child?
      What is one thing you can finish in ten minutes?
      What do people often thank you for?
      What would you like less of this week?
      What would you like more of this week?
      What is the kindest thing someone did for you lately?
      What is a small luxury you enjoy?
      What is the next thing you want to celebrate?
      What was the best part of yesterday?
      Which song fits your day so far?
      What do you want to do differently next time?
      What problem would you love to solve?
    `),
  ];
})();
