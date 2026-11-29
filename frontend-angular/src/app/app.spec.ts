import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('muestra el logo F16 y el nombre de la barbería en la barra superior', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const marca = (fixture.nativeElement as HTMLElement).querySelector('.marca');
    expect(marca?.querySelector('img')?.getAttribute('alt')).toBe('F16');
    expect(marca?.textContent).toContain('HOUSE BARBER');
  });
});