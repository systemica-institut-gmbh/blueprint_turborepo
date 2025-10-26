"use client";

// UI Components
import {
  Button,
  Input,
  Progress,
  Code,
  Calendar,
  H1, H2, H3, H4, H5, H6,
  Paragraph, Text, Span,
  Checkbox,
  RadioGroup, RadioGroupItem,
  Switch,
  Textarea,
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
  Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage,
  InputOTP, InputOTPGroup, InputOTPSlot, InputOTPSeparator,
  FloatingLabelInput,
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
  Popover, PopoverContent, PopoverTrigger,
  Tooltip, TooltipContent, TooltipProvider, TooltipTrigger,
  Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList,
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
  Badge,
  Avatar, AvatarFallback, AvatarImage,
  Alert, AlertDescription, AlertTitle,
  Separator,
  Skeleton,
  Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator,
  Tabs, TabsContent, TabsList, TabsTrigger,
  Toggle,
  ToggleGroup, ToggleGroupItem,
  Collapsible, CollapsibleContent, CollapsibleTrigger,
  ScrollArea,
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
  Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger,
  NavigationMenu, NavigationMenuContent, NavigationMenuItem, NavigationMenuLink, NavigationMenuList, NavigationMenuTrigger,
  Accordion, AccordionContent, AccordionItem, AccordionTrigger,
  HoverCard, HoverCardContent, HoverCardTrigger,
  AsyncSelect,
  AsyncMultiSelect,
  NestedMultiSelector,
  FileUpload,
  SortableListField,
  DataTableFacetedFilter,
  HoldButton,
  GoogleButton,
  NoData,
  DisclaimerText,
  Link as UILink
} from '@repo/ui';

// Component Components
import {
  ThemeSwitcher,
  InfiniteScroll,
  FetchingOverlay,
  ZodFormWrapper,
  NotFound,
  PasswordInput,
  PasswordValidation,
  RecoveryCode,
  HeroSection
} from '@repo/components';

import Link from 'next/link';
import { useState } from 'react';
import { z } from 'zod';

export default function HomePage() {
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [isChecked, setIsChecked] = useState(false);
  const [switchValue, setSwitchValue] = useState(false);
  const [password, setPassword] = useState("");
  const [progress, setProgress] = useState(33);

  return (
    <TooltipProvider>
      <div className="min-h-screen">
        {/* Hero Section Component */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20">
          <HeroSection
            animatedText="Complete Design System for Modern Applications"
            imageSrc="/home/rotter-kollegen-home.webp"
            imageAlt="Blueprint Design System - Modern component library showcase"
            imageWidth={640}
            imageHeight={427}
            desktopContent={
              <>
                <div className="space-y-4">
                  <Paragraph textColor="secondary">
                    Building modern web applications requires reliable, accessible, and beautiful components. Blueprint provides everything you need with 60+ production-ready components built with React, TypeScript, and Tailwind CSS.
                  </Paragraph>
                  <Paragraph textColor="secondary">
                    Our design system emphasizes developer experience with type-safe components, comprehensive documentation, and a flexible theming system. Each component follows accessibility best practices and is optimized for performance.
                  </Paragraph>
                  <Paragraph textColor="secondary">
                    Whether you're creating a simple landing page or a complex enterprise application, Blueprint gives you the foundation to build consistent, professional user interfaces quickly and efficiently.
                  </Paragraph>
                </div>
                <div className="space-y-4">
                  <Paragraph textColor="secondary">
                    We believe in making development easier through thoughtful design and excellent tooling. Blueprint integrates seamlessly with Next.js, includes extensive TypeScript support, and provides a cohesive visual language.
                  </Paragraph>
                  <Paragraph textColor="secondary">
                    Explore our components for forms, navigation, data display, dialogs, and more. Start building today.
                  </Paragraph>
                  <div className="flex gap-4 mt-4">
                    <Button asChild>
                      <Link href="#components">View Components</Link>
                    </Button>
                    <ThemeSwitcher />
                  </div>
                </div>
              </>
            }
            mobileContent={
              <>
                <Paragraph textColor="secondary">
                  Building modern web applications requires reliable, accessible, and beautiful components. Blueprint provides everything you need with 60+ production-ready components built with React, TypeScript, and Tailwind CSS.
                </Paragraph>
                <Paragraph textColor="secondary">
                  Our design system emphasizes developer experience with type-safe components, comprehensive documentation, and a flexible theming system. Each component follows accessibility best practices and is optimized for performance.
                </Paragraph>
                <Paragraph textColor="secondary">
                  Whether you're creating a simple landing page or a complex enterprise application, Blueprint gives you the foundation to build consistent, professional user interfaces quickly and efficiently.
                </Paragraph>
                <Paragraph textColor="secondary">
                  We believe in making development easier through thoughtful design and excellent tooling. Explore our components and start building today.
                </Paragraph>
                <div className="flex gap-4 flex-wrap mt-4">
                  <Button asChild>
                    <Link href="#components">View Components</Link>
                  </Button>
                  <ThemeSwitcher />
                </div>
              </>
            }
          />
        </div>

        {/* Typography Section */}
        <section id="components" className="py-16 border-b">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <H2 className="mb-8">Typography</H2>
            <div className="space-y-4">
              <H1>Heading 1 - Hero Title</H1>
              <H2>Heading 2 - Section Title</H2>
              <H3>Heading 3 - Subsection Title</H3>
              <H4>Heading 4 - Card Title</H4>
              <H5>Heading 5 - Small Title</H5>
              <H6>Heading 6 - Tiny Title</H6>
              <Paragraph size="lg">Large paragraph text for introductions</Paragraph>
              <Paragraph>Default paragraph text for content</Paragraph>
              <Paragraph size="sm" textColor="secondary">Small muted text for details</Paragraph>
              <Code>const example = "code snippet";</Code>
              <DisclaimerText>This is a disclaimer text component</DisclaimerText>
            </div>
          </div>
        </section>

        {/* Buttons & Interactive Section */}
        <section className="py-16 border-b">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <H2 className="mb-8">Buttons & Interactive Elements</H2>
            <div className="space-y-8">
              <div>
                <H3 className="mb-4">Button Variants</H3>
                <div className="flex flex-wrap gap-4">
                  <Button variant="primary">Primary</Button>
                  <Button variant="secondary">Secondary</Button>
                  <Button variant="danger">Danger</Button>
                  <Button variant="success">Success</Button>
                  <Button variant="outline">Outline</Button>
                  <Button variant="ghost">Ghost</Button>
                  <Button variant="link">Link</Button>
                </div>
              </div>

              <div>
                <H3 className="mb-4">Button Sizes</H3>
                <div className="flex flex-wrap gap-4 items-center">
                  <Button size="sm">Small</Button>
                  <Button size="md">Medium</Button>
                  <Button size="lg">Large</Button>
                  <Button size="xl">Extra Large</Button>
                  <Button size="icon">📱</Button>
                </div>
              </div>

              <div>
                <H3 className="mb-4">Special Buttons</H3>
                <div className="flex flex-wrap gap-4">
                  <GoogleButton text="Sign in with Google" onGoogleRedirect={() => console.log('Google sign in')} />
                  <HoldButton onHoldComplete={() => alert('Hold complete!')} holdDuration={2000}>
                    Hold to Confirm
                  </HoldButton>
                </div>
              </div>

              {/* <div>
                <H3 className="mb-4">Toggle Components</H3>
                <div className="flex flex-wrap gap-4 items-center">
                  <Toggle>Toggle</Toggle>
                  <ToggleGroup type="single">
                    <ToggleGroupItem value="left">Left</ToggleGroupItem>
                    <ToggleGroupItem value="center">Center</ToggleGroupItem>
                    <ToggleGroupItem value="right">Right</ToggleGroupItem>
                  </ToggleGroup>
                </div>
              </div> */}
            </div>
          </div>
        </section>

        {/* Form Components Section */}
        <section className="py-16 border-b bg-background-secondary">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <H2 className="mb-8">Form Components</H2>
            <div className="grid md:grid-cols-2 gap-8">
              <div className="space-y-6">
                <div>
                  <H3 className="mb-4">Input Fields</H3>
                  <div className="space-y-4">
                    <Input placeholder="Standard Input" />
                    <FloatingLabelInput label="Floating Label" id="floating" />
                    <Input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Password Input"
                    />
                  </div>
                </div>

                <div>
                  <H3 className="mb-4">Textarea & Select</H3>
                  <div className="space-y-4">
                    <Textarea placeholder="Type your message..." />
                    <Select>
                      <SelectTrigger>
                        <SelectValue placeholder="Select an option" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="option1">Option 1</SelectItem>
                        <SelectItem value="option2">Option 2</SelectItem>
                        <SelectItem value="option3">Option 3</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div>
                  <H3 className="mb-4">OTP Input</H3>
                  <InputOTP maxLength={6}>
                    <InputOTPGroup>
                      <InputOTPSlot index={0} />
                      <InputOTPSlot index={1} />
                      <InputOTPSlot index={2} />
                    </InputOTPGroup>
                    <InputOTPSeparator />
                    <InputOTPGroup>
                      <InputOTPSlot index={3} />
                      <InputOTPSlot index={4} />
                      <InputOTPSlot index={5} />
                    </InputOTPGroup>
                  </InputOTP>
                </div>
              </div>

              <div className="space-y-6">
                <div>
                  <H3 className="mb-4">Checkboxes & Radio</H3>
                  <div className="space-y-4">
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="terms"
                        checked={isChecked}
                        onCheckedChange={(checked) => setIsChecked(checked as boolean)}
                      />
                      <label htmlFor="terms" className="text-sm">Accept terms and conditions</label>
                    </div>

                    <RadioGroup defaultValue="option1">
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="option1" id="r1" />
                        <label htmlFor="r1">Option 1</label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="option2" id="r2" />
                        <label htmlFor="r2">Option 2</label>
                      </div>
                    </RadioGroup>
                  </div>
                </div>

                <div>
                  <H3 className="mb-4">Switch & Progress</H3>
                  <div className="space-y-4">
                    <div className="flex items-center space-x-2">
                      <Switch
                        id="airplane-mode"
                        checked={switchValue}
                        onCheckedChange={setSwitchValue}
                      />
                      <label htmlFor="airplane-mode">Airplane Mode</label>
                    </div>
                    <div className="space-y-2">
                      <Progress value={progress} />
                      <div className="flex gap-2">
                        <Button size="sm" onClick={() => setProgress(Math.max(0, progress - 10))}>-</Button>
                        <Button size="sm" onClick={() => setProgress(Math.min(100, progress + 10))}>+</Button>
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <H3 className="mb-4">File Upload</H3>
                  <FileUpload
                    onFilesChange={(files) => console.log('Files:', files)}
                    acceptedFileTypes={['image/*']}
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Data Display Components */}
        <section className="py-16 border-b">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <H2 className="mb-8">Data Display</H2>

            <div className="space-y-8">
              <div>
                <H3 className="mb-4">Cards & Badges</H3>
                <div className="grid md:grid-cols-3 gap-4">
                  <div className="p-6 border rounded-lg bg-background">
                    <H4 className="mb-2">Card Title</H4>
                    <Paragraph size="sm" textColor="secondary">
                      Card content with text and badges
                    </Paragraph>
                    <div className="flex gap-2 mt-4">
                      <Badge>Default</Badge>
                      <Badge variant="secondary">Secondary</Badge>
                      <Badge variant="destructive">Destructive</Badge>
                      <Badge variant="outline">Outline</Badge>
                    </div>
                  </div>

                  <div className="p-6 border rounded-lg bg-background">
                    <div className="flex items-center gap-4 mb-4">
                      <Avatar>
                        <AvatarImage src="https://github.com/shadcn.png" />
                        <AvatarFallback>CN</AvatarFallback>
                      </Avatar>
                      <div>
                        <H5>Username</H5>
                        <Paragraph size="sm" textColor="secondary">@handle</Paragraph>
                      </div>
                    </div>
                    <Paragraph size="sm">Card with avatar component</Paragraph>
                  </div>

                  <div className="p-6 border rounded-lg bg-background">
                    <Skeleton className="h-4 w-full mb-2" />
                    <Skeleton className="h-4 w-3/4 mb-4" />
                    <Skeleton className="h-20 w-full" />
                  </div>
                </div>
              </div>

              <div>
                <H3 className="mb-4">Alerts</H3>
                <div className="space-y-4">
                  <Alert>
                    <AlertTitle>Default Alert</AlertTitle>
                    <AlertDescription>This is a default alert message</AlertDescription>
                  </Alert>
                  <Alert variant="destructive">
                    <AlertTitle>Error Alert</AlertTitle>
                    <AlertDescription>This is an error alert message</AlertDescription>
                  </Alert>
                </div>
              </div>

              <div>
                <H3 className="mb-4">Table</H3>
                <div className="border rounded-lg">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      <TableRow>
                        <TableCell className="font-medium">John Doe</TableCell>
                        <TableCell><Badge>Active</Badge></TableCell>
                        <TableCell>john@example.com</TableCell>
                        <TableCell className="text-right">$250.00</TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell className="font-medium">Jane Smith</TableCell>
                        <TableCell><Badge variant="secondary">Pending</Badge></TableCell>
                        <TableCell>jane@example.com</TableCell>
                        <TableCell className="text-right">$150.00</TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </div>
              </div>

              <div>
                <H3 className="mb-4">No Data State</H3>
                <NoData />
              </div>
            </div>
          </div>
        </section>

        {/* Dialogs & Overlays */}
        <section className="py-16 border-b bg-background-secondary">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <H2 className="mb-8">Dialogs & Overlays</H2>

            <div className="flex flex-wrap gap-4">
              <Dialog>
                <DialogTrigger asChild>
                  <Button>Open Dialog</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Dialog Title</DialogTitle>
                    <DialogDescription>
                      This is a dialog description with more information.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="py-4">
                    <Input placeholder="Enter something..." />
                  </div>
                  <DialogFooter>
                    <Button variant="outline">Cancel</Button>
                    <Button>Save</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>

              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="danger">Delete Item</Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This action cannot be undone. This will permanently delete the item.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction>Delete</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>

              <Sheet>
                <SheetTrigger asChild>
                  <Button variant="outline">Open Sheet</Button>
                </SheetTrigger>
                <SheetContent>
                  <SheetHeader>
                    <SheetTitle>Sheet Title</SheetTitle>
                    <SheetDescription>
                      This is a sheet component for side panels
                    </SheetDescription>
                  </SheetHeader>
                  <div className="py-4">
                    <Paragraph>Sheet content goes here</Paragraph>
                  </div>
                </SheetContent>
              </Sheet>

              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline">Open Popover</Button>
                </PopoverTrigger>
                <PopoverContent>
                  <div className="space-y-2">
                    <H4>Popover Title</H4>
                    <Paragraph size="sm">Popover content with more details</Paragraph>
                  </div>
                </PopoverContent>
              </Popover>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="outline">Hover Me</Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Tooltip content</p>
                </TooltipContent>
              </Tooltip>

              <HoverCard>
                <HoverCardTrigger asChild>
                  <Button variant="outline">Hover Card</Button>
                </HoverCardTrigger>
                <HoverCardContent className="w-80">
                  <div className="flex gap-4">
                    <Avatar>
                      <AvatarFallback>HC</AvatarFallback>
                    </Avatar>
                    <div className="space-y-1">
                      <H5>Hover Card</H5>
                      <Paragraph size="sm" textColor="secondary">
                        Rich content in a hover card
                      </Paragraph>
                    </div>
                  </div>
                </HoverCardContent>
              </HoverCard>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline">Dropdown Menu</Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuLabel>My Account</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem>Profile</DropdownMenuItem>
                  <DropdownMenuItem>Settings</DropdownMenuItem>
                  <DropdownMenuItem>Logout</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </section>

        {/* Navigation & Layout */}
        <section className="py-16 border-b">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <H2 className="mb-8">Navigation & Layout</H2>

            <div className="space-y-8">
              <div>
                <H3 className="mb-4">Breadcrumbs</H3>
                <Breadcrumb>
                  <BreadcrumbList>
                    <BreadcrumbItem>
                      <BreadcrumbLink href="/">Home</BreadcrumbLink>
                    </BreadcrumbItem>
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                      <BreadcrumbLink href="/docs">Docs</BreadcrumbLink>
                    </BreadcrumbItem>
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                      <BreadcrumbPage>Current Page</BreadcrumbPage>
                    </BreadcrumbItem>
                  </BreadcrumbList>
                </Breadcrumb>
              </div>

              <Separator />

              <div>
                <H3 className="mb-4">Tabs</H3>
                <Tabs defaultValue="tab1" className="w-full">
                  <TabsList>
                    <TabsTrigger value="tab1">Tab 1</TabsTrigger>
                    <TabsTrigger value="tab2">Tab 2</TabsTrigger>
                    <TabsTrigger value="tab3">Tab 3</TabsTrigger>
                  </TabsList>
                  <TabsContent value="tab1">
                    <div className="p-6 border rounded-lg bg-background">
                      <Paragraph>Content for Tab 1</Paragraph>
                    </div>
                  </TabsContent>
                  <TabsContent value="tab2">
                    <div className="p-6 border rounded-lg bg-background">
                      <Paragraph>Content for Tab 2</Paragraph>
                    </div>
                  </TabsContent>
                  <TabsContent value="tab3">
                    <div className="p-6 border rounded-lg bg-background">
                      <Paragraph>Content for Tab 3</Paragraph>
                    </div>
                  </TabsContent>
                </Tabs>
              </div>

              <div>
                <H3 className="mb-4">Accordion</H3>
                <Accordion type="single" collapsible className="w-full">
                  <AccordionItem value="item-1">
                    <AccordionTrigger>Section 1</AccordionTrigger>
                    <AccordionContent>
                      Content for section 1 with detailed information
                    </AccordionContent>
                  </AccordionItem>
                  <AccordionItem value="item-2">
                    <AccordionTrigger>Section 2</AccordionTrigger>
                    <AccordionContent>
                      Content for section 2 with detailed information
                    </AccordionContent>
                  </AccordionItem>
                  <AccordionItem value="item-3">
                    <AccordionTrigger>Section 3</AccordionTrigger>
                    <AccordionContent>
                      Content for section 3 with detailed information
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </div>

              <div>
                <H3 className="mb-4">Collapsible</H3>
                <Collapsible>
                  <CollapsibleTrigger asChild>
                    <Button variant="outline" className="w-full justify-between">
                      Click to expand
                      <span>▼</span>
                    </Button>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="mt-4 p-4 border rounded-lg">
                    <Paragraph>This is collapsible content that can be toggled</Paragraph>
                  </CollapsibleContent>
                </Collapsible>
              </div>
            </div>
          </div>
        </section>

        {/* Special Components */}
        {/* <section className="py-16 border-b bg-background-secondary">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <H2 className="mb-8">Calendar & Date Selection</H2>
            <div className="flex justify-center">
              <div className="p-6 border rounded-lg bg-background inline-block">
                <Calendar
                  mode="single"
                  selected={date}
                  onSelect={setDate}
                  className="rounded-md border"
                />
              </div>
            </div>
          </div>
        </section> */}

        {/* Auth Components */}
        <section className="py-16 border-b">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <H2 className="mb-8">Auth Components</H2>
            <div className="max-w-md mx-auto space-y-6">
              <div className="p-6 border rounded-lg bg-background">
                <H3 className="mb-4">Password Validation</H3>
                <ZodFormWrapper
                  schema={z.object({
                    password: z.string().min(8),
                    confirmPassword: z.string().optional()
                  })}
                  onSubmit={(data) => console.log(data)}
                  defaultValues={{ password: "", confirmPassword: "" }}
                >
                  {(form) => (
                    <div className="space-y-4">
                      <PasswordInput
                        form={form}
                        name="password"
                        label="Password"
                        id="password-demo"
                      />
                      <PasswordValidation form={form} name="password" />
                    </div>
                  )}
                </ZodFormWrapper>
              </div>

              <div className="p-6 border rounded-lg bg-background">
                <H3 className="mb-4">Recovery Code</H3>
                <RecoveryCode
                  value=""
                  onChange={(value: string) => console.log('Code:', value)}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Footer */}
        <section className="py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <H2 className="mb-4">Complete Design System</H2>
            <Paragraph size="lg" textColor="secondary" className="mb-8">
              60+ production-ready components from @repo/ui and @repo/components
            </Paragraph>
            <div className="flex gap-4 justify-center">
              <Button asChild>
                <Link href="/auth">Explore Auth</Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href="/calendar">View Calendar</Link>
              </Button>
            </div>
          </div>
        </section>
      </div>
    </TooltipProvider>
  );
}