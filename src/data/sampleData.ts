import type { FlowState } from '../types/flow';

export const createSampleState = (): FlowState => {
  const now = new Date().toISOString();

  return {
    profile: {
      name: 'Victor',
      currency: '$',
      pin: '1234',
      pinEnabled: true,
    },
    reminders: [
      {
        id: 'rem-1',
        title: 'Reunión con Eber',
        time: '11:00 AM',
        priority: 'Urgente',
        description: 'Diseños listos para revisión',
        isToday: true,
        completed: false,
        archived: false,
        createdAt: now,
      },
      {
        id: 'rem-2',
        title: 'Enviar cotización',
        time: '2:30 PM',
        description: 'Propuesta de diseño UI y prototipo',
        isToday: true,
        completed: true,
        archived: false,
        createdAt: now,
      },
      {
        id: 'rem-3',
        title: 'Revisar saldo de clientes',
        time: '4:00 PM',
        description: 'Confirmar transferencias pendientes',
        isToday: true,
        completed: false,
        archived: false,
        createdAt: now,
      },
    ],
    clients: [
      {
        id: 'cli-1',
        name: 'Eber',
        createdAt: now,
        jobs: [
          {
            id: 'job-1',
            description: 'Diseño logo y branding',
            amount: 20,
            date: now,
            paid: false,
          },
          {
            id: 'job-2',
            description: 'Diseño UI App Mobile',
            amount: 100,
            date: now,
            paid: false,
          },
        ],
        payments: [],
      },
      {
        id: 'cli-2',
        name: 'María Gómez',
        createdAt: now,
        jobs: [
          {
            id: 'job-3',
            description: 'Diseño Web',
            amount: 80,
            date: now,
            paid: false,
          },
        ],
        payments: [],
      },
      {
        id: 'cli-3',
        name: 'Carlos Ruiz',
        createdAt: now,
        jobs: [
          {
            id: 'job-4',
            description: 'Edición de Video',
            amount: 140,
            date: now,
            paid: false,
          },
        ],
        payments: [],
      },
    ],
  };
};
