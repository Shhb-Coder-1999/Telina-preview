import Alpine from 'alpinejs';
import landingNav from './landing-nav.js';
import chapterCarousel from './chapter-carousel.js';
import siteNavigation from './site-navigation.js';
import contactDetails from './contact-details.js';
import marketingPlaybooks from './marketing-playbooks.js';
import blogRail from '../../pages/home/assets/js/blog-rail.js';
import aboutTour from '../../pages/home/assets/js/about-tour.js';
import blogArchive from '../../pages/blog/archive-controller.js';
import blogArticle from '../../pages/blog/reader-controller.js';
import voipSamples from './voip-samples.js';
import crmHero from './crm-hero.js';
import { enableSectionScroll } from './section-scroll.js';
import { enableHashNavigation } from './hash-navigation.js';
import { enableSmoothScroll } from './smooth-scroll.js';
import { enableEditorialReveals } from './editorial-reveals.js';
import { enableFooterWordmark } from './footer-wordmark.js';
import swipeRail from '../../components/swipe-rail/controller.js';
import '../css/site.css';

window.Alpine = Alpine;
Alpine.data('siteNavigation', siteNavigation);
Alpine.data('contactDetails', contactDetails);
Alpine.data('chapterCarousel', chapterCarousel);
Alpine.data('landingNav', landingNav);
Alpine.data('marketingPlaybooks', marketingPlaybooks);
Alpine.data('blogRail', blogRail);
Alpine.data('aboutTour', aboutTour);
Alpine.data('blogArchive', blogArchive);
Alpine.data('blogArticle', blogArticle);
Alpine.data('voipSamples', voipSamples);
Alpine.data('crmHero', crmHero);
Alpine.data('swipeRail', swipeRail);
async function startAlpine() {
  if (document.querySelector('[x-data^="contactPage("]')) {
    try {
      const { default: contactPage } = await import('../../pages/contact/contact-controller.js');
      Alpine.data('contactPage', contactPage);
    } catch (error) {
      console.error('Telina contact controller could not load.', error);
    }
  }
  Alpine.start();
}

void startAlpine();

enableHashNavigation(enableSectionScroll());
enableSmoothScroll();
enableEditorialReveals();
enableFooterWordmark();
