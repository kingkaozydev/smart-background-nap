using System;
using System.Runtime.InteropServices;

internal static partial class SmartBackgroundNap
{
    private sealed class TrayFlyoutModel
    {
        public string SessionMode { get; set; }
        public string SessionModeLabel { get; set; }
        public string Telemetry { get; set; }
        public string ThemeMode { get; set; }
        public bool MotorOn { get; set; }
        public bool StartupOn { get; set; }
        public bool LearningOn { get; set; }
        public bool ZeroPingOn { get; set; }
        public bool UpdateAutoOn { get; set; }
    }

    private sealed class SmartNapTrayFlyout : System.Windows.Window
    {
        private const double OpeningFocusGraceMilliseconds = 260.0;
        private readonly TrayFlyoutModel model;
        private readonly Action<string> commandCallback;
        private readonly TrayFlyoutPalette palette;
        private System.Windows.Threading.DispatcherTimer activationRetryTimer;
        private DateTime shownAtUtc = DateTime.MinValue;
        private bool activationObserved;
        private bool closing;

        public SmartNapTrayFlyout(TrayFlyoutModel model, Action<string> commandCallback)
        {
            this.model = model ?? new TrayFlyoutModel();
            this.commandCallback = commandCallback;
            bool light = String.Equals(ResolveWindowThemeMode(this.model.ThemeMode), "light", StringComparison.OrdinalIgnoreCase);
            palette = light ? TrayFlyoutPalette.Light() : TrayFlyoutPalette.Dark();

            Title = AppName;
            Width = 336.0;
            SizeToContent = System.Windows.SizeToContent.Height;
            WindowStartupLocation = System.Windows.WindowStartupLocation.Manual;
            WindowStyle = System.Windows.WindowStyle.None;
            ResizeMode = System.Windows.ResizeMode.NoResize;
            ShowInTaskbar = false;
            ShowActivated = true;
            Topmost = true;
            AllowsTransparency = false;
            Background = System.Windows.Media.Brushes.Transparent;
            UseLayoutRounding = true;
            SnapsToDevicePixels = true;
            Content = BuildContent();

            SourceInitialized += delegate
            {
                IntPtr hwnd = new System.Windows.Interop.WindowInteropHelper(this).Handle;
                ApplyThemeWindowFrame(hwnd, this.model.ThemeMode, true);
            };
            Activated += delegate { activationObserved = true; };
            Deactivated += delegate
            {
                Dispatcher.BeginInvoke(new Action(delegate
                {
                    if (closing || !IsVisible || IsActive) { return; }
                    double visibleMilliseconds = (DateTime.UtcNow - shownAtUtc).TotalMilliseconds;
                    if (!activationObserved || visibleMilliseconds < OpeningFocusGraceMilliseconds)
                    {
                        ScheduleActivationRetry(OpeningFocusGraceMilliseconds - visibleMilliseconds);
                        return;
                    }
                    CloseSafely();
                }), System.Windows.Threading.DispatcherPriority.ApplicationIdle);
            };
            Closed += delegate { StopActivationRetry(); };
            PreviewKeyDown += delegate(object sender, System.Windows.Input.KeyEventArgs e)
            {
                if (e.Key == System.Windows.Input.Key.Escape)
                {
                    e.Handled = true;
                    CloseSafely();
                }
            };
        }

        public void ShowNearCursor()
        {
            shownAtUtc = DateTime.UtcNow;
            Show();
            UpdateLayout();
            PositionNearCursor();
            BringToForeground();
            ScheduleActivationRetry(90.0);
        }

        private void BringToForeground()
        {
            if (closing || !IsVisible) { return; }
            IntPtr hwnd = new System.Windows.Interop.WindowInteropHelper(this).Handle;
            bool foreground = hwnd != IntPtr.Zero && SetForegroundWindow(hwnd);
            bool activated = Activate();
            if (foreground || activated || IsActive || (hwnd != IntPtr.Zero && GetForegroundWindow() == hwnd))
            {
                activationObserved = true;
                System.Windows.Input.Keyboard.Focus(FindFirstAction(Content as System.Windows.DependencyObject));
            }
        }

        private void ScheduleActivationRetry(double delayMilliseconds)
        {
            if (closing || !IsVisible) { return; }
            if (activationRetryTimer == null)
            {
                activationRetryTimer = new System.Windows.Threading.DispatcherTimer(System.Windows.Threading.DispatcherPriority.Input);
                activationRetryTimer.Tick += delegate
                {
                    activationRetryTimer.Stop();
                    if (!closing && IsVisible && !IsActive) { BringToForeground(); }
                };
            }
            activationRetryTimer.Stop();
            activationRetryTimer.Interval = TimeSpan.FromMilliseconds(Math.Max(40.0, delayMilliseconds));
            activationRetryTimer.Start();
        }

        private void StopActivationRetry()
        {
            if (activationRetryTimer != null) { activationRetryTimer.Stop(); }
        }

        private System.Windows.FrameworkElement BuildContent()
        {
            System.Windows.Controls.Border frame = new System.Windows.Controls.Border();
            frame.CornerRadius = new System.Windows.CornerRadius(18.0);
            frame.BorderThickness = new System.Windows.Thickness(1.0);
            frame.BorderBrush = palette.FrameBorder;
            frame.Background = palette.Frame;
            frame.Padding = new System.Windows.Thickness(10.0);

            System.Windows.Controls.ScrollViewer scroller = new System.Windows.Controls.ScrollViewer();
            scroller.HorizontalScrollBarVisibility = System.Windows.Controls.ScrollBarVisibility.Disabled;
            scroller.VerticalScrollBarVisibility = System.Windows.Controls.ScrollBarVisibility.Auto;
            scroller.CanContentScroll = true;

            System.Windows.Controls.StackPanel content = new System.Windows.Controls.StackPanel();
            content.Orientation = System.Windows.Controls.Orientation.Vertical;
            content.Children.Add(CreateHeader());
            content.Children.Add(CreateSeparator(6.0, 7.0));
            content.Children.Add(CreateActionRow("\uE8A7", "Abrir Smart Nap", "Painel principal", "open", null, false));
            content.Children.Add(CreateActionRow("\uE945", "Otimizar agora", "Executar um passe imediato", "optimize", null, true));
            content.Children.Add(CreateActionRow(model.MotorOn ? "\uE71A" : "\uE768", model.MotorOn ? "Pausar motor" : "Retomar motor", model.MotorOn ? "Motor ativo" : "Motor pausado", "toggle-motor", model.MotorOn, false));

            content.Children.Add(CreateSectionLabel("Modo da sessão"));
            content.Children.Add(CreateModeGrid());

            content.Children.Add(CreateSectionLabel("Recursos"));
            content.Children.Add(CreateActionRow("\uE968", "Zero Ping", "Proteção de rede", "toggle-zero-ping", model.ZeroPingOn, false));
            content.Children.Add(CreateActionRow("\uE82F", "Smart Learning", "Aprendizado local", "toggle-learning", model.LearningOn, false));
            content.Children.Add(CreateActionRow("\uE7B8", "Iniciar com o Windows", "Abrir automaticamente", "toggle-startup", model.StartupOn, false));
            content.Children.Add(CreateActionRow("\uE895", "Atualizações automáticas", "Verificar em segundo plano", "toggle-update-auto", model.UpdateAutoOn, false));

            content.Children.Add(CreateSeparator(7.0, 6.0));
            content.Children.Add(CreateFooter());
            scroller.Content = content;
            frame.Child = scroller;
            return frame;
        }

        private System.Windows.FrameworkElement CreateHeader()
        {
            System.Windows.Controls.Grid grid = new System.Windows.Controls.Grid();
            grid.Margin = new System.Windows.Thickness(7.0, 6.0, 7.0, 4.0);
            grid.ColumnDefinitions.Add(new System.Windows.Controls.ColumnDefinition { Width = new System.Windows.GridLength(1.0, System.Windows.GridUnitType.Star) });
            grid.ColumnDefinitions.Add(new System.Windows.Controls.ColumnDefinition { Width = System.Windows.GridLength.Auto });

            System.Windows.Controls.StackPanel copy = new System.Windows.Controls.StackPanel();
            System.Windows.Controls.TextBlock title = CreateText("Smart Nap", 16.0, System.Windows.FontWeights.SemiBold, palette.Text);
            System.Windows.Controls.StackPanel status = new System.Windows.Controls.StackPanel { Orientation = System.Windows.Controls.Orientation.Horizontal, Margin = new System.Windows.Thickness(0.0, 3.0, 0.0, 0.0) };
            System.Windows.Shapes.Ellipse dot = new System.Windows.Shapes.Ellipse { Width = 7.0, Height = 7.0, Fill = model.MotorOn ? palette.Success : palette.Warning, Margin = new System.Windows.Thickness(0.0, 0.0, 6.0, 0.0), VerticalAlignment = System.Windows.VerticalAlignment.Center };
            status.Children.Add(dot);
            status.Children.Add(CreateText((model.MotorOn ? "Motor ativo" : "Motor pausado") + " · " + (model.SessionModeLabel ?? "Auto"), 11.0, System.Windows.FontWeights.Medium, palette.SecondaryText));
            copy.Children.Add(title);
            copy.Children.Add(status);
            if (!String.IsNullOrWhiteSpace(model.Telemetry))
            {
                System.Windows.Controls.TextBlock telemetry = CreateText(model.Telemetry, 10.0, System.Windows.FontWeights.Normal, palette.TertiaryText);
                telemetry.Margin = new System.Windows.Thickness(0.0, 5.0, 0.0, 0.0);
                telemetry.TextTrimming = System.Windows.TextTrimming.CharacterEllipsis;
                copy.Children.Add(telemetry);
            }
            System.Windows.Controls.Grid.SetColumn(copy, 0);
            grid.Children.Add(copy);

            System.Windows.Controls.Border badge = new System.Windows.Controls.Border();
            badge.CornerRadius = new System.Windows.CornerRadius(999.0);
            badge.Padding = new System.Windows.Thickness(9.0, 5.0, 9.0, 5.0);
            badge.Background = model.MotorOn ? palette.SuccessSoft : palette.WarningSoft;
            badge.BorderBrush = model.MotorOn ? palette.SuccessBorder : palette.WarningBorder;
            badge.BorderThickness = new System.Windows.Thickness(1.0);
            badge.Child = CreateText(model.MotorOn ? "Ativo" : "Pausado", 10.0, System.Windows.FontWeights.SemiBold, model.MotorOn ? palette.Success : palette.Warning);
            badge.VerticalAlignment = System.Windows.VerticalAlignment.Top;
            System.Windows.Controls.Grid.SetColumn(badge, 1);
            grid.Children.Add(badge);
            return grid;
        }

        private System.Windows.FrameworkElement CreateModeGrid()
        {
            string[] labels = new string[] { "Auto", "Jogos", "Competitivo", "Live", "Trabalho", "Foco" };
            string[] values = new string[] { "Auto", "Gaming", "Competitive", "Streamer", "Work", "Focus" };
            System.Windows.Controls.Primitives.UniformGrid grid = new System.Windows.Controls.Primitives.UniformGrid();
            grid.Columns = 3;
            grid.Margin = new System.Windows.Thickness(3.0, 0.0, 3.0, 3.0);

            for (int index = 0; index < labels.Length; index++)
            {
                string value = values[index];
                bool active = String.Equals(NormalizeSessionMode(model.SessionMode), NormalizeSessionMode(value), StringComparison.OrdinalIgnoreCase);
                System.Windows.Controls.Button button = CreateBaseButton(active ? palette.AccentSoft : palette.Control, active ? palette.AccentSoftHover : palette.ControlHover, active ? palette.AccentPressed : palette.ControlPressed, 9.0);
                button.Height = 32.0;
                button.Margin = new System.Windows.Thickness(3.0);
                button.BorderThickness = new System.Windows.Thickness(1.0);
                button.BorderBrush = active ? palette.AccentBorder : palette.ControlBorder;
                button.Content = CreateText(labels[index], 10.5, active ? System.Windows.FontWeights.SemiBold : System.Windows.FontWeights.Medium, active ? palette.Accent : palette.SecondaryText);
                string commandId = "mode:" + value;
                System.Windows.Automation.AutomationProperties.SetName(button, "Modo " + labels[index]);
                button.Click += delegate { InvokeCommand(commandId); };
                grid.Children.Add(button);
            }
            return grid;
        }

        private System.Windows.FrameworkElement CreateActionRow(string glyph, string title, string detail, string commandId, bool? active, bool primary)
        {
            System.Windows.Media.Brush normal = primary ? palette.Accent : palette.Transparent;
            System.Windows.Media.Brush hover = primary ? palette.AccentHover : palette.ControlHover;
            System.Windows.Media.Brush pressed = primary ? palette.AccentPressed : palette.ControlPressed;
            System.Windows.Controls.Button button = CreateBaseButton(normal, hover, pressed, 10.0);
            button.MinHeight = primary ? 42.0 : 40.0;
            button.Margin = new System.Windows.Thickness(2.0, 1.0, 2.0, 1.0);
            button.Padding = new System.Windows.Thickness(10.0, 5.0, 9.0, 5.0);
            System.Windows.Automation.AutomationProperties.SetName(button, title);

            System.Windows.Controls.Grid row = new System.Windows.Controls.Grid();
            row.ColumnDefinitions.Add(new System.Windows.Controls.ColumnDefinition { Width = new System.Windows.GridLength(25.0) });
            row.ColumnDefinitions.Add(new System.Windows.Controls.ColumnDefinition { Width = new System.Windows.GridLength(1.0, System.Windows.GridUnitType.Star) });
            row.ColumnDefinitions.Add(new System.Windows.Controls.ColumnDefinition { Width = System.Windows.GridLength.Auto });

            System.Windows.Controls.TextBlock icon = CreateText(glyph, 15.0, System.Windows.FontWeights.Normal, primary ? palette.PrimaryText : palette.SecondaryText);
            icon.FontFamily = new System.Windows.Media.FontFamily("Segoe Fluent Icons, Segoe MDL2 Assets");
            icon.VerticalAlignment = System.Windows.VerticalAlignment.Center;
            System.Windows.Controls.Grid.SetColumn(icon, 0);
            row.Children.Add(icon);

            System.Windows.Controls.StackPanel copy = new System.Windows.Controls.StackPanel { VerticalAlignment = System.Windows.VerticalAlignment.Center };
            copy.Children.Add(CreateText(title, 11.5, System.Windows.FontWeights.SemiBold, primary ? palette.PrimaryText : palette.Text));
            if (!String.IsNullOrWhiteSpace(detail))
            {
                System.Windows.Controls.TextBlock detailText = CreateText(detail, 9.5, System.Windows.FontWeights.Normal, primary ? palette.PrimarySecondaryText : palette.TertiaryText);
                detailText.Margin = new System.Windows.Thickness(0.0, 1.0, 0.0, 0.0);
                copy.Children.Add(detailText);
            }
            System.Windows.Controls.Grid.SetColumn(copy, 1);
            row.Children.Add(copy);

            System.Windows.FrameworkElement trailing = active.HasValue ? CreateToggle(active.Value) : CreateChevron(primary);
            trailing.VerticalAlignment = System.Windows.VerticalAlignment.Center;
            System.Windows.Controls.Grid.SetColumn(trailing, 2);
            row.Children.Add(trailing);

            button.Content = row;
            button.Click += delegate { InvokeCommand(commandId); };
            return button;
        }

        private System.Windows.FrameworkElement CreateFooter()
        {
            System.Windows.Controls.Grid footer = new System.Windows.Controls.Grid();
            footer.Margin = new System.Windows.Thickness(2.0, 0.0, 2.0, 1.0);
            footer.ColumnDefinitions.Add(new System.Windows.Controls.ColumnDefinition { Width = new System.Windows.GridLength(1.0, System.Windows.GridUnitType.Star) });
            footer.ColumnDefinitions.Add(new System.Windows.Controls.ColumnDefinition { Width = new System.Windows.GridLength(6.0) });
            footer.ColumnDefinitions.Add(new System.Windows.Controls.ColumnDefinition { Width = System.Windows.GridLength.Auto });

            System.Windows.Controls.Button updates = CreateBaseButton(palette.Control, palette.ControlHover, palette.ControlPressed, 9.0);
            updates.Height = 34.0;
            updates.Padding = new System.Windows.Thickness(10.0, 0.0, 10.0, 0.0);
            updates.HorizontalContentAlignment = System.Windows.HorizontalAlignment.Left;
            updates.Content = CreateText("Baixar versão oficial", 10.5, System.Windows.FontWeights.SemiBold, palette.SecondaryText);
            System.Windows.Automation.AutomationProperties.SetName(updates, "Baixar versão oficial");
            updates.Click += delegate { InvokeCommand("download"); };
            System.Windows.Controls.Grid.SetColumn(updates, 0);
            footer.Children.Add(updates);

            System.Windows.Controls.Button exit = CreateBaseButton(palette.Transparent, palette.DangerSoft, palette.DangerPressed, 9.0);
            exit.Width = 38.0;
            exit.Height = 34.0;
            exit.ToolTip = "Sair do Smart Nap";
            System.Windows.Controls.TextBlock exitIcon = CreateText("\uE8BB", 14.0, System.Windows.FontWeights.Normal, palette.Danger);
            exitIcon.FontFamily = new System.Windows.Media.FontFamily("Segoe Fluent Icons, Segoe MDL2 Assets");
            exit.Content = exitIcon;
            System.Windows.Automation.AutomationProperties.SetName(exit, "Sair do Smart Nap");
            exit.Click += delegate { InvokeCommand("exit"); };
            System.Windows.Controls.Grid.SetColumn(exit, 2);
            footer.Children.Add(exit);
            return footer;
        }

        private System.Windows.Controls.Button CreateBaseButton(System.Windows.Media.Brush normal, System.Windows.Media.Brush hover, System.Windows.Media.Brush pressed, double radius)
        {
            System.Windows.Controls.Button button = new System.Windows.Controls.Button();
            button.Background = normal;
            button.BorderThickness = new System.Windows.Thickness(0.0);
            button.BorderBrush = palette.ControlBorder;
            button.Foreground = palette.Text;
            button.Cursor = System.Windows.Input.Cursors.Hand;
            button.HorizontalContentAlignment = System.Windows.HorizontalAlignment.Stretch;
            button.VerticalContentAlignment = System.Windows.VerticalAlignment.Center;
            button.FocusVisualStyle = null;
            button.Template = CreateButtonTemplate(radius);
            button.MouseEnter += delegate { if (button.IsEnabled) { button.Background = hover; } };
            button.MouseLeave += delegate { button.Background = normal; };
            button.PreviewMouseLeftButtonDown += delegate { if (button.IsEnabled) { button.Background = pressed; } };
            button.PreviewMouseLeftButtonUp += delegate { if (button.IsEnabled) { button.Background = hover; } };
            return button;
        }

        private static System.Windows.Controls.ControlTemplate CreateButtonTemplate(double radius)
        {
            System.Windows.Controls.ControlTemplate template = new System.Windows.Controls.ControlTemplate(typeof(System.Windows.Controls.Button));
            System.Windows.FrameworkElementFactory border = new System.Windows.FrameworkElementFactory(typeof(System.Windows.Controls.Border));
            border.SetValue(System.Windows.Controls.Border.CornerRadiusProperty, new System.Windows.CornerRadius(radius));
            border.SetBinding(System.Windows.Controls.Border.BackgroundProperty, new System.Windows.Data.Binding("Background") { RelativeSource = new System.Windows.Data.RelativeSource(System.Windows.Data.RelativeSourceMode.TemplatedParent) });
            border.SetBinding(System.Windows.Controls.Border.BorderBrushProperty, new System.Windows.Data.Binding("BorderBrush") { RelativeSource = new System.Windows.Data.RelativeSource(System.Windows.Data.RelativeSourceMode.TemplatedParent) });
            border.SetBinding(System.Windows.Controls.Border.BorderThicknessProperty, new System.Windows.Data.Binding("BorderThickness") { RelativeSource = new System.Windows.Data.RelativeSource(System.Windows.Data.RelativeSourceMode.TemplatedParent) });
            border.SetBinding(System.Windows.Controls.Border.PaddingProperty, new System.Windows.Data.Binding("Padding") { RelativeSource = new System.Windows.Data.RelativeSource(System.Windows.Data.RelativeSourceMode.TemplatedParent) });

            System.Windows.FrameworkElementFactory presenter = new System.Windows.FrameworkElementFactory(typeof(System.Windows.Controls.ContentPresenter));
            presenter.SetValue(System.Windows.Controls.ContentPresenter.HorizontalAlignmentProperty, System.Windows.HorizontalAlignment.Stretch);
            presenter.SetValue(System.Windows.Controls.ContentPresenter.VerticalAlignmentProperty, System.Windows.VerticalAlignment.Center);
            presenter.SetBinding(System.Windows.Controls.ContentPresenter.ContentProperty, new System.Windows.Data.Binding("Content") { RelativeSource = new System.Windows.Data.RelativeSource(System.Windows.Data.RelativeSourceMode.TemplatedParent) });
            border.AppendChild(presenter);
            template.VisualTree = border;
            return template;
        }

        private System.Windows.FrameworkElement CreateToggle(bool active)
        {
            System.Windows.Controls.Border track = new System.Windows.Controls.Border();
            track.Width = 30.0;
            track.Height = 18.0;
            track.CornerRadius = new System.Windows.CornerRadius(999.0);
            track.Background = active ? palette.Accent : palette.ToggleOff;
            track.Padding = new System.Windows.Thickness(2.0);
            System.Windows.Shapes.Ellipse knob = new System.Windows.Shapes.Ellipse();
            knob.Width = 14.0;
            knob.Height = 14.0;
            knob.Fill = palette.PrimaryText;
            knob.HorizontalAlignment = active ? System.Windows.HorizontalAlignment.Right : System.Windows.HorizontalAlignment.Left;
            track.Child = knob;
            return track;
        }

        private System.Windows.FrameworkElement CreateChevron(bool primary)
        {
            System.Windows.Controls.TextBlock chevron = CreateText("\uE76C", 11.0, System.Windows.FontWeights.Normal, primary ? palette.PrimaryText : palette.TertiaryText);
            chevron.FontFamily = new System.Windows.Media.FontFamily("Segoe Fluent Icons, Segoe MDL2 Assets");
            return chevron;
        }

        private System.Windows.FrameworkElement CreateSectionLabel(string label)
        {
            System.Windows.Controls.TextBlock text = CreateText(label, 9.5, System.Windows.FontWeights.SemiBold, palette.TertiaryText);
            text.Margin = new System.Windows.Thickness(10.0, 10.0, 10.0, 4.0);
            return text;
        }

        private System.Windows.FrameworkElement CreateSeparator(double top, double bottom)
        {
            System.Windows.Controls.Border line = new System.Windows.Controls.Border();
            line.Height = 1.0;
            line.Background = palette.Separator;
            line.Margin = new System.Windows.Thickness(7.0, top, 7.0, bottom);
            return line;
        }

        private static System.Windows.Controls.TextBlock CreateText(string text, double size, System.Windows.FontWeight weight, System.Windows.Media.Brush brush)
        {
            System.Windows.Controls.TextBlock block = new System.Windows.Controls.TextBlock();
            block.Text = text ?? "";
            block.FontFamily = new System.Windows.Media.FontFamily("Segoe UI Variable Text, Segoe UI");
            block.FontSize = size;
            block.FontWeight = weight;
            block.Foreground = brush;
            block.TextTrimming = System.Windows.TextTrimming.CharacterEllipsis;
            block.VerticalAlignment = System.Windows.VerticalAlignment.Center;
            return block;
        }

        private void InvokeCommand(string commandId)
        {
            if (closing) { return; }
            closing = true;
            try { Close(); } catch { }
            try { if (commandCallback != null) { commandCallback(commandId); } } catch (Exception ex) { WriteCrash(ex); }
        }

        private void CloseSafely()
        {
            if (closing) { return; }
            closing = true;
            StopActivationRetry();
            try { Close(); } catch { }
        }

        private void PositionNearCursor()
        {
            try
            {
                IntPtr hwnd = new System.Windows.Interop.WindowInteropHelper(this).Handle;
                System.Drawing.Point cursor = System.Windows.Forms.Control.MousePosition;
                System.Windows.Forms.Screen screen = System.Windows.Forms.Screen.FromPoint(cursor);
                System.Drawing.Rectangle work = screen.WorkingArea;
                System.Windows.PresentationSource source = System.Windows.PresentationSource.FromVisual(this);
                double scaleX = 1.0;
                double scaleY = 1.0;
                if (source != null && source.CompositionTarget != null)
                {
                    System.Windows.Media.Matrix matrix = source.CompositionTarget.TransformToDevice;
                    scaleX = matrix.M11;
                    scaleY = matrix.M22;
                }

                MaxHeight = Math.Max(360.0, (work.Height - 24.0) / Math.Max(0.1, scaleY));
                UpdateLayout();
                int width = Math.Max(1, (int)Math.Ceiling(ActualWidth * scaleX));
                int height = Math.Max(1, (int)Math.Ceiling(ActualHeight * scaleY));
                int left = cursor.X - width + 20;
                int top = cursor.Y - height - 10;
                if (top < work.Top + 8) { top = cursor.Y + 10; }
                left = Math.Max(work.Left + 8, Math.Min(left, work.Right - width - 8));
                top = Math.Max(work.Top + 8, Math.Min(top, work.Bottom - height - 8));
                SetWindowPos(hwnd, new IntPtr(-1), left, top, width, height, 0x0040);
            }
            catch
            {
            }
        }

        private static System.Windows.IInputElement FindFirstAction(System.Windows.DependencyObject root)
        {
            if (root == null) { return null; }
            if (root is System.Windows.Controls.Button && ((System.Windows.Controls.Button)root).IsEnabled) { return (System.Windows.Controls.Button)root; }
            int count = System.Windows.Media.VisualTreeHelper.GetChildrenCount(root);
            for (int index = 0; index < count; index++)
            {
                System.Windows.IInputElement found = FindFirstAction(System.Windows.Media.VisualTreeHelper.GetChild(root, index));
                if (found != null) { return found; }
            }
            return null;
        }

        [DllImport("user32.dll")]
        private static extern bool SetForegroundWindow(IntPtr hwnd);

        [DllImport("user32.dll")]
        private static extern IntPtr GetForegroundWindow();

        [DllImport("user32.dll")]
        private static extern bool SetWindowPos(IntPtr hwnd, IntPtr insertAfter, int x, int y, int width, int height, uint flags);
    }

    private sealed class TrayFlyoutPalette
    {
        public System.Windows.Media.Brush Frame { get; private set; }
        public System.Windows.Media.Brush FrameBorder { get; private set; }
        public System.Windows.Media.Brush Text { get; private set; }
        public System.Windows.Media.Brush SecondaryText { get; private set; }
        public System.Windows.Media.Brush TertiaryText { get; private set; }
        public System.Windows.Media.Brush PrimaryText { get; private set; }
        public System.Windows.Media.Brush PrimarySecondaryText { get; private set; }
        public System.Windows.Media.Brush Transparent { get; private set; }
        public System.Windows.Media.Brush Control { get; private set; }
        public System.Windows.Media.Brush ControlHover { get; private set; }
        public System.Windows.Media.Brush ControlPressed { get; private set; }
        public System.Windows.Media.Brush ControlBorder { get; private set; }
        public System.Windows.Media.Brush ToggleOff { get; private set; }
        public System.Windows.Media.Brush Separator { get; private set; }
        public System.Windows.Media.Brush Accent { get; private set; }
        public System.Windows.Media.Brush AccentHover { get; private set; }
        public System.Windows.Media.Brush AccentPressed { get; private set; }
        public System.Windows.Media.Brush AccentSoft { get; private set; }
        public System.Windows.Media.Brush AccentSoftHover { get; private set; }
        public System.Windows.Media.Brush AccentBorder { get; private set; }
        public System.Windows.Media.Brush Success { get; private set; }
        public System.Windows.Media.Brush SuccessSoft { get; private set; }
        public System.Windows.Media.Brush SuccessBorder { get; private set; }
        public System.Windows.Media.Brush Warning { get; private set; }
        public System.Windows.Media.Brush WarningSoft { get; private set; }
        public System.Windows.Media.Brush WarningBorder { get; private set; }
        public System.Windows.Media.Brush Danger { get; private set; }
        public System.Windows.Media.Brush DangerSoft { get; private set; }
        public System.Windows.Media.Brush DangerPressed { get; private set; }

        public static TrayFlyoutPalette Light()
        {
            return Create(true);
        }

        public static TrayFlyoutPalette Dark()
        {
            return Create(false);
        }

        private static TrayFlyoutPalette Create(bool light)
        {
            TrayFlyoutPalette palette = new TrayFlyoutPalette();
            palette.Frame = Brush(light ? 218 : 210, light ? 248 : 30, light ? 248 : 30, light ? 250 : 32);
            palette.FrameBorder = Brush(light ? 150 : 34, light ? 255 : 255, light ? 255 : 255, light ? 255 : 255);
            palette.Text = Brush(255, light ? 29 : 245, light ? 29 : 245, light ? 31 : 247);
            palette.SecondaryText = Brush(255, light ? 80 : 206, light ? 80 : 206, light ? 86 : 212);
            palette.TertiaryText = Brush(255, light ? 112 : 154, light ? 112 : 154, light ? 118 : 162);
            palette.PrimaryText = Brush(255, 255, 255, 255);
            palette.PrimarySecondaryText = Brush(220, 255, 255, 255);
            palette.Transparent = System.Windows.Media.Brushes.Transparent;
            palette.Control = Brush(light ? 96 : 34, light ? 255 : 255, light ? 255 : 255, light ? 255 : 255);
            palette.ControlHover = Brush(light ? 170 : 30, light ? 232 : 255, light ? 232 : 255, light ? 236 : 255);
            palette.ControlPressed = Brush(light ? 210 : 46, light ? 222 : 255, light ? 222 : 255, light ? 228 : 255);
            palette.ControlBorder = Brush(light ? 26 : 24, light ? 0 : 255, light ? 0 : 255, light ? 0 : 255);
            palette.ToggleOff = Brush(light ? 38 : 64, 120, 120, 128);
            palette.Separator = Brush(light ? 20 : 24, light ? 0 : 255, light ? 0 : 255, light ? 0 : 255);
            palette.Accent = Brush(255, 0, 122, 255);
            palette.AccentHover = Brush(255, 0, 111, 232);
            palette.AccentPressed = Brush(255, 0, 99, 207);
            palette.AccentSoft = Brush(light ? 24 : 42, 10, 132, 255);
            palette.AccentSoftHover = Brush(light ? 38 : 56, 10, 132, 255);
            palette.AccentBorder = Brush(light ? 50 : 72, 10, 132, 255);
            palette.Success = Brush(255, light ? 31 : 48, light ? 138 : 209, light ? 68 : 88);
            palette.SuccessSoft = Brush(light ? 24 : 30, 52, 199, 89);
            palette.SuccessBorder = Brush(light ? 50 : 58, 52, 199, 89);
            palette.Warning = Brush(255, 255, light ? 149 : 159, light ? 0 : 10);
            palette.WarningSoft = Brush(light ? 24 : 30, 255, 159, 10);
            palette.WarningBorder = Brush(light ? 50 : 58, 255, 159, 10);
            palette.Danger = Brush(255, 255, light ? 59 : 69, light ? 48 : 58);
            palette.DangerSoft = Brush(light ? 22 : 30, 255, 69, 58);
            palette.DangerPressed = Brush(light ? 36 : 46, 255, 69, 58);
            return palette;
        }

        private static System.Windows.Media.Brush Brush(int alpha, int red, int green, int blue)
        {
            System.Windows.Media.SolidColorBrush brush = new System.Windows.Media.SolidColorBrush(System.Windows.Media.Color.FromArgb(
                (byte)Math.Max(0, Math.Min(255, alpha)),
                (byte)Math.Max(0, Math.Min(255, red)),
                (byte)Math.Max(0, Math.Min(255, green)),
                (byte)Math.Max(0, Math.Min(255, blue))));
            brush.Freeze();
            return brush;
        }
    }
}
