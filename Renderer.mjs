import { render } from "ink";
import React from "react";

class Renderer {
  #instance = null;
  #component = null;

  /**
   * @param {React.Component} component
   * @param {object} initialState
   */
  start(component, initialState = {}) {
    this.#component = component;
    this.#instance = render(React.createElement(component, initialState));
  }

  /**
   * @param {object} state
   */
  update(state) {
    if (!this.#instance) return;
    this.#instance.rerender(React.createElement(this.#component, state));
  }

  stop() {
    if (!this.#instance) return;
    this.#instance.unmount();
    this.#instance = null;
  }
}

export default Renderer;
