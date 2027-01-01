import '@testing-library/jest-dom';

Element.prototype.getBoundingClientRect = function getBoundingClientRect(): DOMRect {
  return { x: 10, y: 10, left: 10, top: 10, width: 20, height: 20, right: 30, bottom: 30, toJSON: () => ({}) } as DOMRect;
};

type Field = HTMLInputElement | HTMLTextAreaElement;

function browserEdit(field: Field, text: string, inputType: string): boolean {
  const start = field.selectionStart ?? field.value.length;
  const end = field.selectionEnd ?? start;
  const next = field.value.slice(0, start) + text + field.value.slice(end);
  const proto = field instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value')?.set?.call(field, next);
  field.setSelectionRange(start + text.length, start + text.length);
  field.dispatchEvent(new InputEvent('input', { bubbles: true, inputType, data: text === '' ? null : text }));
  return true;
}

document.execCommand = function execCommand(command: string, _showUi?: boolean, value?: string): boolean {
  const field = document.activeElement;
  if (!(field instanceof HTMLInputElement) && !(field instanceof HTMLTextAreaElement)) return false;
  if (command === 'insertText') return browserEdit(field, value ?? '', 'insertText');
  return command === 'delete' ? browserEdit(field, '', 'deleteContentBackward') : false;
};
