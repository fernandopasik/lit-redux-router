/* eslint-disable max-lines */
import { html, LitElement, nothing, type TemplateResult } from 'lit';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import { connect, installRouter } from 'pwa-helpers';
import type { LazyStore } from 'pwa-helpers/lazy-reducer-enhancer.ts';
import type { Store } from 'redux';
import { addRoute, setActiveRoute } from './actions.ts';
import { getRouteParams, isRouteActive, type State } from './selectors.ts';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export let RouteClass: any;

export interface LitRoute extends LitElement {
  active: boolean;
  component?: string;
  path?: string | undefined;
  resolve?: () => Promise<void>;
  loading?: string;
  scrollOpt?: ScrollIntoViewOptions | boolean;
  scrollDisable: boolean;
}

// eslint-disable-next-line max-lines-per-function
export default (store: LazyStore & Store): void => {
  //
  /**
   * Element that renders its content or a component
   * when browser route matches
   * @element lit-route
   * @demo ../demo/index.html
   */
  class Route extends connect(store)(LitElement) implements LitRoute {
    public static override properties = {
      active: { reflect: true, type: Boolean },
      component: { type: String },
      isResolving: { state: true },
      loading: { type: String },
      params: { state: true },
      path: { type: String },
      resolve: {},
      scrollDisable: { type: Boolean },
      scrollOpt: { type: Object },
    };

    private static routerInstalled = false;

    declare public active: boolean;

    declare public component?: string;

    declare public path?: string | undefined;

    declare public resolve?: () => Promise<void>;

    declare public loading?: string;

    declare public scrollOpt?: ScrollIntoViewOptions | boolean;

    declare public scrollDisable: boolean;

    declare protected params: Record<string, string>;

    declare protected isResolving: boolean;

    public constructor() {
      super();
      this.active = false;
      this.scrollDisable = false;
      this.params = {};
      this.isResolving = false;
    }

    // eslint-disable-next-line @typescript-eslint/no-misused-promises
    public override async firstUpdated(): Promise<void> {
      await this.updateComplete;
      if (!Route.routerInstalled) {
        installRouter(({ pathname, search, hash }: Location): void => {
          const path = pathname + search + hash;
          store.dispatch(setActiveRoute(path));
        });
        Route.routerInstalled = true;
      }

      let current: HTMLElement | null = this.parentElement;
      let { path } = this;

      while (current) {
        const closestLitRoute: LitRoute | null = current.closest('lit-route');

        if (closestLitRoute) {
          path = `${closestLitRoute.path ?? ''}${path ?? ''}`;
        }

        current = closestLitRoute?.parentElement ?? null;
      }

      const hasChildRoutes = Boolean(this.querySelector('lit-route'));

      if (hasChildRoutes) {
        path = `${path ?? ''}.*`;
      }

      this.path = path;

      if (typeof this.path !== 'undefined') {
        store.dispatch(addRoute(this.path));
      }
    }

    public override stateChanged(newState: State): void {
      const isActive = isRouteActive(newState, this.path);
      const hasBecomeActive = !this.active && isActive;
      this.active = isActive;
      this.params = getRouteParams(newState, this.path);

      if (this.active && this.resolve) {
        this.setResolving();
        this.resolve()
          .then((): void => {
            this.unsetResolving();
          })
          .catch((): void => {
            this.unsetResolving();
          });
      }
      if (this.active && !this.scrollDisable) {
        if (typeof this.scrollOpt === 'undefined') {
          window.scrollTo(0, 0);
        } else if (hasBecomeActive) {
          this.scrollIntoView(this.scrollOpt);
        }
      }
    }

    public override render(): TemplateResult | typeof nothing {
      if (!this.active) {
        return nothing;
      }

      if (this.resolve && this.isResolving) {
        return typeof this.loading === 'undefined' ? nothing : this.getTemplate(this.loading);
      }

      if (typeof this.component === 'undefined') {
        return html`<slot></slot>`;
      }

      return this.getTemplate(this.component, this.params);
    }

    private getTemplate(
      component: string,
      attributesObject?: Record<string, unknown>,
    ): TemplateResult {
      const tagName = component.replace(/[^A-Za-z0-9-]/u, '');
      let attributes = '';

      if (attributesObject) {
        attributes = Object.keys(attributesObject)
          .map((param: string): string => ` ${param}="${this.params[param] ?? ''}"`)
          .join('');
      }

      const template = `<${tagName}${attributes}></${tagName}>`;

      return html`${unsafeHTML(template)}`;
    }

    private setResolving(): void {
      if (
        typeof this.component !== 'undefined' &&
        typeof window.customElements.get(this.component) === 'undefined'
      ) {
        this.isResolving = true;
      }
    }

    private unsetResolving(): void {
      if (
        typeof this.component !== 'undefined' &&
        typeof window.customElements.get(this.component) !== 'undefined'
      ) {
        this.isResolving = false;
      }
    }
  }

  window.customElements.define('lit-route', Route);

  RouteClass = Route;
};

declare global {
  interface HTMLElementTagNameMap {
    'lit-route': LitRoute;
  }
  interface Window {
    decodeURIComponent: (encodedURIComponent: string) => string;
  }
}
