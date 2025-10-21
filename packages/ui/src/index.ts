// Components
export { Button, buttonVariants, type ButtonProps, type ButtonVariants } from './button';
export { Input, inputVariants, type InputProps, type InputVariants } from './input';
export { Progress, progressVariants, type ProgressProps, type ProgressVariants } from './progress';
export { Card } from './card';
export { Code } from './code';
export { Calendar, CalendarDayButton, type CalendarProps } from './calendar';

// Typography Components
export {
  Heading,
  H1,
  H2,
  H3,
  H4,
  H5,
  H6,
  headingVariants,
  type HeadingProps,
  type HeadingVariants
} from './heading';

export {
  Text,
  Paragraph,
  Span,
  Label,
  textVariants,
  type TextProps,
  type TextVariants
} from './text';

export { Link } from './link';
export { DisclaimerText } from './disclaimer-text';

// Form Components
export { Checkbox } from './checkbox';
export { RadioGroup, RadioGroupItem } from './radio-group';
export { Switch } from './switch';
export { Textarea } from './textarea';
export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from './select';
export {
  useFormField,
  Form,
  FormItem,
  FormLabel,
  FormControl,
  FormDescription,
  FormMessage,
  FormField,
} from './form';

// Input Components
export { InputOTP, InputOTPGroup, InputOTPSlot, InputOTPSeparator } from './input-otp';
export {
  FloatingInput,
  FloatingLabel,
  FloatingLabelInput,
  type FloatingLabelInputProps
} from './floating-label-input';

// Dialog & Overlay Components
export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
} from './dialog';

export {
  AlertDialog,
  AlertDialogPortal,
  AlertDialogOverlay,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
} from './alert-dialog';

export { Popover, PopoverTrigger, PopoverContent, PopoverAnchor } from './popover';
export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from './tooltip';

// Command Components
export {
  Command,
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandShortcut,
  CommandSeparator,
} from './command';

// Data Display Components
export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
} from './table';
export { Badge, badgeVariants } from './badge';
export { Avatar, AvatarImage, AvatarFallback } from './avatar';
export { Alert, AlertTitle, AlertDescription } from './alert';
export { Separator } from './separator';
export { Skeleton } from './skeleton';
export {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
  BreadcrumbEllipsis,
} from './breadcrumb';

// Advanced Components
export { Tabs, TabsList, TabsTrigger, TabsContent } from './tabs';
export { Toggle, toggleVariants } from './toggle';
export { ToggleGroup, ToggleGroupItem } from './toggle-group';
export { Collapsible, CollapsibleTrigger, CollapsibleContent } from './collapsible';
export { ScrollArea, ScrollBar } from './scroll-area';
export {
  DropdownMenu,
  DropdownMenuPortal,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
} from './dropdown-menu';

// Shadcn Components
export {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription
} from './sheet';

export {
  NavigationMenu,
  NavigationMenuList,
  NavigationMenuItem,
  NavigationMenuTrigger,
  NavigationMenuContent,
  NavigationMenuLink
} from './navigation-menu';

export {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent
} from './accordion';

export {
  HoverCard,
  HoverCardTrigger,
  HoverCardContent
} from './hover-card';

// Custom Components (Phase 2)
export { AsyncSelect, type AsyncSelectProps, type Option } from './async-select';
export { AsyncMultiSelect, type AsyncMultiSelectProps } from './multi-select';
export { default as NestedMultiSelector, type ItemSelection } from './nested-multi-selector';
export { FileUpload } from './file-upload';
export { SortableListField } from './sortable-list';
export { DataTableFacetedFilter } from './fracted-filter';
export { default as HoldButton } from './hold-button';
export { default as GoogleButton } from './google-button';
export { default as NoData } from './no-data';

// Hooks
export { useDebounce, useAdvancedDebounce } from './hooks/use-debounce';

// Utilities
export { cn } from './utils';