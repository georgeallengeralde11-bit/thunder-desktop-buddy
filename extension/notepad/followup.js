// A draft for the person who has the task. It can be changed and copied. Nothing is sent from here.
(() => {
  const T = globalThis.Thunder;
  T.copyText = async (text) => {
    try { await navigator.clipboard.writeText(text); return; } catch { /* a frame on a page may not: the older way works there */ }
    const box = document.createElement('textarea'); box.value = text; document.body.append(box); box.select();
    const ok = document.execCommand('copy'); box.remove();
    if (!ok) throw new Error('Chrome would not let me copy that. Select the text and press Ctrl+C.');
  };
  T.followUpBox = ({ task, person, done, fail }) => {
    const box = document.createElement('div'), area = document.createElement('textarea'), row = document.createElement('div'), now = Date.now(); let turn = 0;
    const button = (text, run) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.onclick = run; return b; };
    box.className = 'follow'; row.className = 'line'; area.value = T.followUp(task, person, now); area.rows = 5; area.setAttribute('aria-label', `Message to ${person.name}`);
    const copy = button('Copy message', async () => {
      try { await T.copyText(area.value); } catch (e) { return fail(e.message); }
      await chrome.runtime.sendMessage({ type: 'task-followed', id: task.id }).catch(() => {}); done(`Copied. Paste it wherever you talk to ${person.name.split(/\s+/)[0]}.`);
    });
    copy.className = 'main';
    row.append(copy, button('Other words', () => { area.value = T.followUp(task, person, now, ++turn); }));
    box.append(area, row);
    return box;
  };
})();
