/** Справочники для фильтров и формы создания (не каталог анкет). Имена совпадают с `skills.name` в БД. */

export const ROLE_OPTIONS = [
  { value: 'backend', label: 'Backend-разработчик' },
  { value: 'frontend', label: 'Frontend-разработчик' },
  { value: 'fullstack', label: 'Fullstack-разработчик' },
  { value: 'mobile', label: 'Mobile-разработчик' },
  { value: 'ml', label: 'ML-инженер' },
  { value: 'data', label: 'Data-инженер' },
  { value: 'devops', label: 'DevOps-инженер' },
  { value: 'qa', label: 'QA-инженер' },
  { value: 'design', label: 'UI/UX-дизайнер' },
  { value: 'pm', label: 'Product-менеджер' },
] as const

export type RoleFocus = (typeof ROLE_OPTIONS)[number]['value']

export const ROLE_LABELS: Record<RoleFocus, string> = Object.fromEntries(
  ROLE_OPTIONS.map((item) => [item.value, item.label]),
) as Record<RoleFocus, string>

export const CREATE_FORMAT_OPTIONS = ['Онлайн', 'Очно'] as const

export const STACK_GROUPS = [
  {
    title: 'Языки',
    items: [
      'Python',
      'JavaScript',
      'TypeScript',
      'Java',
      'C#',
      'C++',
      'C',
      'Go',
      'Rust',
      'PHP',
      'Ruby',
      'Kotlin',
      'Swift',
      'Dart',
      'Scala',
      'Elixir',
      'Haskell',
      'Lua',
      'R',
      'MATLAB',
    ],
  },
  {
    title: 'Фронтенд',
    items: ['React', 'Vue', 'Angular', 'Next.js', 'Svelte', 'HTML/CSS', 'Tailwind CSS', 'Redux'],
  },
  {
    title: 'Бэкенд',
    items: ['Node.js', 'Django', 'FastAPI', 'Flask', 'Spring', 'NestJS', 'Express', 'Laravel', '.NET', 'Ruby on Rails'],
  },
  {
    title: 'Мобильная разработка',
    items: ['Flutter', 'React Native', 'SwiftUI', 'Jetpack Compose'],
  },
  {
    title: 'Базы данных',
    items: ['PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'SQLite', 'Elasticsearch', 'ClickHouse', 'Oracle'],
  },
  {
    title: 'Аналитика и ML',
    items: ['Machine Learning', 'PyTorch', 'TensorFlow', 'Pandas', 'Spark', 'Data Science', 'scikit-learn', 'NLP'],
  },
  {
    title: 'DevOps',
    items: ['Docker', 'Kubernetes', 'Linux', 'Git', 'AWS', 'CI/CD', 'Nginx', 'Terraform', 'GitHub Actions'],
  },
  {
    title: 'Дизайн',
    items: ['Figma', 'Product', 'UX/UI', 'Photoshop', 'Illustrator'],
  },
  {
    title: 'QA',
    items: ['Playwright', 'Selenium', 'Postman', 'Jest', 'Cypress'],
  },
] as const

export const UNIVERSITY_OPTIONS = [
  'ВШЭ',
  'МГУ',
  'ИТМО',
  'МФТИ',
  'СПбГУ',
  'СПбГУАП',
  'РТУ МИРЭА',
] as const

export const FORMAT_OPTIONS = ['Онлайн', 'Очно', 'Гибрид'] as const
