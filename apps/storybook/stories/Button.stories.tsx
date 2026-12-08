import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { Button } from '@illuminaite/react';

const meta = {
  title: 'Core/Button',
  component: Button,
  args: { children: 'Create report', onPress: fn() },
  argTypes: {
    variant: { control: 'inline-radio', options: ['primary', 'secondary', 'ghost', 'danger'] },
    size: { control: 'inline-radio', options: ['md', 'sm'] },
  },
  parameters: {
    docs: {
      description: {
        component:
          'Use for actions. One primary button per view. Use **danger** only for destructive actions, always with a confirmation. Labels are verbs, three words or fewer.',
      },
    },
  },
} satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {};
export const Secondary: Story = { args: { variant: 'secondary', children: 'Export' } };
export const Ghost: Story = { args: { variant: 'ghost', children: 'Cancel' } };
export const Danger: Story = { args: { variant: 'danger', children: 'Delete report' } };
export const Small: Story = { args: { size: 'sm' } };
export const Loading: Story = { args: { isLoading: true } };
export const Disabled: Story = { args: { isDisabled: true } };

export const AllVariants: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
      <Button {...args}>Create report</Button>
      <Button {...args} variant="secondary">Export</Button>
      <Button {...args} variant="ghost">Cancel</Button>
      <Button {...args} variant="danger">Delete</Button>
      <Button {...args} isLoading>Saving</Button>
      <Button {...args} isDisabled>Disabled</Button>
    </div>
  ),
};
