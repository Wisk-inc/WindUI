// Bundle entry. The default export follows the anywidget module convention, so the same file is
// used by the web page (index.html calls render({el})) and by the notebook widget
// (anywidget calls render({model, el}) and requests then travel over the widget channel).
import { mount } from './main.js';
import { createBridgeFetch } from './bridge.js';

export default {
  render({ model, el }) {
    if (!model) {
      el.classList.add('cc-root');
      return mount(el);
    }
    const root = document.createElement('div');
    root.className = 'cc-root cc-embedded';
    root.style.setProperty('--cc-height', model.get('height') || '820px');
    el.appendChild(root);
    const bridgeFetch = createBridgeFetch(model);
    const unmount = mount(root, { embedded: true, fetch: bridgeFetch });
    return () => {
      unmount();
      bridgeFetch.dispose();
      root.remove();
    };
  },
};
