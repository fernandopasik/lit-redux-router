import { css, html, LitElement, type TemplateResult } from 'lit';

class MyProduct extends LitElement {
  public static override properties = {
    id: { type: String },
    name: { type: String },
  };

  public static override styles = css`
    h1 {
      margin-top: 0;
      margin-bottom: 16px;
    }
  `;

  declare public id: string;

  declare protected name: string;

  public constructor() {
    super();
    this.id = '';
    this.name = '';
  }

  public override render(): TemplateResult {
    return html`<h1>Product ${this.id} ${this.name}</h1>`;
  }
}

customElements.define('my-product', MyProduct);
