import { defineConfig } from 'sanity';
import { structureTool } from 'sanity/structure';
import { schemaTypes } from './src/sanity/schemaTypes';

const projectId =
  import.meta.env.PUBLIC_SANITY_PROJECT_ID || 'unconfigured-project';
const dataset = import.meta.env.PUBLIC_SANITY_DATASET || 'production';

export default defineConfig({
  name: 'krainii-legal-studio',
  title: 'Адвокат Олександр Крайній — CMS',
  projectId,
  dataset,
  plugins: [
    structureTool({
      structure: (S) =>
        S.list()
          .title('Управління сайтом')
          .items([
            S.listItem()
              .title('⚙️ Контакти та налаштування')
              .id('siteSettings')
              .child(
                S.document()
                  .schemaType('siteSettings')
                  .documentId('siteSettings')
                  .title('Контакти та налаштування сайту')
              ),
            S.divider(),
            S.listItem()
              .title('🇺🇦 Блог — Статті (UA)')
              .child(
                S.documentList()
                  .title('Статті блогу (Українська)')
                  .schemaType('post')
                  .filter('_type == "post" && language == "uk"')
                  .initialValueTemplates([
                    S.initialValueTemplateItem('post-uk'),
                  ])
              ),
            S.listItem()
              .title('🇵🇱 Blog — Artykuły (PL)')
              .child(
                S.documentList()
                  .title('Artykuły blogowe (Polski)')
                  .schemaType('post')
                  .filter('_type == "post" && language == "pl"')
                  .initialValueTemplates([
                    S.initialValueTemplateItem('post-pl'),
                  ])
              ),
            S.divider(),
            S.listItem()
              .title('🇺🇦 Послуги адвоката (UA)')
              .child(
                S.documentList()
                  .title('Юридичні послуги (Українська)')
                  .schemaType('service')
                  .filter('_type == "service" && language == "uk"')
                  .defaultOrdering([{ field: 'order', direction: 'asc' }])
                  .initialValueTemplates([
                    S.initialValueTemplateItem('service-uk'),
                  ])
              ),
            S.listItem()
              .title('🇵🇱 Usługi prawne (PL)')
              .child(
                S.documentList()
                  .title('Usługi prawne (Polski)')
                  .schemaType('service')
                  .filter('_type == "service" && language == "pl"')
                  .defaultOrdering([{ field: 'order', direction: 'asc' }])
                  .initialValueTemplates([
                    S.initialValueTemplateItem('service-pl'),
                  ])
              ),
            S.divider(),
            S.listItem()
              .title('🇺🇦 Часті запитання — FAQ (UA)')
              .child(
                S.documentList()
                  .title('FAQ (Українська)')
                  .schemaType('faq')
                  .filter('_type == "faq" && language == "uk"')
                  .defaultOrdering([{ field: 'order', direction: 'asc' }])
                  .initialValueTemplates([
                    S.initialValueTemplateItem('faq-uk'),
                  ])
              ),
            S.listItem()
              .title('🇵🇱 Częste pytania — FAQ (PL)')
              .child(
                S.documentList()
                  .title('FAQ (Polski)')
                  .schemaType('faq')
                  .filter('_type == "faq" && language == "pl"')
                  .defaultOrdering([{ field: 'order', direction: 'asc' }])
                  .initialValueTemplates([
                    S.initialValueTemplateItem('faq-pl'),
                  ])
              ),
          ]),
    }),
  ],
  schema: {
    types: schemaTypes,
    templates: (prev) => [
      ...prev,
      {
        id: 'post-uk',
        title: 'Стаття блогу (UA)',
        schemaType: 'post',
        value: { language: 'uk' },
      },
      {
        id: 'post-pl',
        title: 'Artykuł blogowy (PL)',
        schemaType: 'post',
        value: { language: 'pl' },
      },
      {
        id: 'service-uk',
        title: 'Послуга (UA)',
        schemaType: 'service',
        value: { language: 'uk' },
      },
      {
        id: 'service-pl',
        title: 'Usługa (PL)',
        schemaType: 'service',
        value: { language: 'pl' },
      },
      {
        id: 'faq-uk',
        title: 'FAQ (UA)',
        schemaType: 'faq',
        value: { language: 'uk' },
      },
      {
        id: 'faq-pl',
        title: 'FAQ (PL)',
        schemaType: 'faq',
        value: { language: 'pl' },
      },
    ],
  },
});
